package com.barbeariaalmeida.service;

import com.barbeariaalmeida.dto.ScheduleDtos.BlockedPeriodResponse;
import com.barbeariaalmeida.dto.ScheduleDtos.CreateBlockedPeriodRequest;
import com.barbeariaalmeida.dto.ScheduleDtos.UpdateScheduleRequest;
import com.barbeariaalmeida.dto.ScheduleDtos.WeeklyHourRequest;
import com.barbeariaalmeida.dto.ScheduleDtos.WeeklyHourResponse;
import com.barbeariaalmeida.entity.Barber;
import com.barbeariaalmeida.entity.BarberBlockedPeriod;
import com.barbeariaalmeida.entity.BarberWeeklyHour;
import com.barbeariaalmeida.repository.BarberBlockedPeriodRepository;
import com.barbeariaalmeida.repository.BarberRepository;
import com.barbeariaalmeida.repository.BarberWeeklyHourRepository;
import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.EnumMap;
import java.util.EnumSet;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
public class BarberScheduleService {

    private final BarberRepository barberRepository;
    private final BarberWeeklyHourRepository weeklyHourRepository;
    private final BarberBlockedPeriodRepository blockedPeriodRepository;

    public BarberScheduleService(
            BarberRepository barberRepository,
            BarberWeeklyHourRepository weeklyHourRepository,
            BarberBlockedPeriodRepository blockedPeriodRepository) {
        this.barberRepository = barberRepository;
        this.weeklyHourRepository = weeklyHourRepository;
        this.blockedPeriodRepository = blockedPeriodRepository;
    }

    @Transactional(readOnly = true)
    public List<WeeklyHourResponse> getSchedule(Long barberId) {
        ensureBarber(barberId);
        return weeklyHourRepository.findByBarberIdOrderByDayOfWeekAsc(barberId).stream()
                .sorted(Comparator.comparing(h -> h.getDayOfWeek().getValue()))
                .map(this::toWeeklyResponse)
                .toList();
    }

    @Transactional
    public List<WeeklyHourResponse> updateSchedule(Long barberId, UpdateScheduleRequest request) {
        Barber barber = ensureBarber(barberId);
        validateUniqueDays(request.days());

        Map<DayOfWeek, WeeklyHourRequest> byDay = new EnumMap<>(DayOfWeek.class);
        for (WeeklyHourRequest day : request.days()) {
            validateDay(day);
            byDay.put(day.dayOfWeek(), day);
        }

        weeklyHourRepository.deleteByBarberId(barberId);
        weeklyHourRepository.flush();

        List<BarberWeeklyHour> saved = new ArrayList<>();
        for (DayOfWeek dayOfWeek : DayOfWeek.values()) {
            WeeklyHourRequest day = byDay.get(dayOfWeek);
            if (day == null) {
                continue;
            }
            BarberWeeklyHour hour = new BarberWeeklyHour();
            hour.setBarber(barber);
            hour.setDayOfWeek(day.dayOfWeek());
            hour.setActive(day.active());
            hour.setWorkStart(day.workStart());
            hour.setWorkEnd(day.workEnd());
            hour.setLunchStart(day.lunchStart());
            hour.setLunchEnd(day.lunchEnd());
            saved.add(weeklyHourRepository.save(hour));
        }

        return saved.stream()
                .sorted(Comparator.comparing(h -> h.getDayOfWeek().getValue()))
                .map(this::toWeeklyResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public Optional<BarberWeeklyHour> findActiveDay(Long barberId, DayOfWeek dayOfWeek) {
        return weeklyHourRepository
                .findByBarberIdAndDayOfWeek(barberId, dayOfWeek)
                .filter(BarberWeeklyHour::isActive);
    }

    @Transactional(readOnly = true)
    public List<BlockedPeriodResponse> listBlocks(Long barberId, LocalDate from, LocalDate to) {
        ensureBarber(barberId);
        if (to.isBefore(from)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Período inválido");
        }
        LocalDateTime rangeStart = from.atStartOfDay();
        LocalDateTime rangeEnd = to.plusDays(1).atStartOfDay();
        return blockedPeriodRepository.findOverlappingRange(barberId, rangeStart, rangeEnd).stream()
                .map(this::toBlockResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<BarberBlockedPeriod> findBlocksOverlapping(
            Long barberId, LocalDateTime rangeStart, LocalDateTime rangeEnd) {
        return blockedPeriodRepository.findOverlappingRange(barberId, rangeStart, rangeEnd);
    }

    @Transactional
    public BlockedPeriodResponse createBlock(Long barberId, CreateBlockedPeriodRequest request) {
        Barber barber = ensureBarber(barberId);
        if (!request.endsAt().isAfter(request.startsAt())) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "O fim do bloqueio deve ser após o início");
        }

        BarberBlockedPeriod block = new BarberBlockedPeriod();
        block.setBarber(barber);
        block.setStartsAt(request.startsAt());
        block.setEndsAt(request.endsAt());
        block.setReason(blankToNull(request.reason()));
        return toBlockResponse(blockedPeriodRepository.save(block));
    }

    @Transactional
    public void deleteBlock(Long barberId, Long blockId) {
        BarberBlockedPeriod block =
                blockedPeriodRepository
                        .findById(blockId)
                        .orElseThrow(
                                () ->
                                        new ResponseStatusException(
                                                HttpStatus.NOT_FOUND, "Bloqueio não encontrado"));
        if (!block.getBarber().getId().equals(barberId)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Bloqueio de outro barbeiro");
        }
        blockedPeriodRepository.delete(block);
    }

    @Transactional
    public void ensureDefaultSchedule(Barber barber) {
        if (weeklyHourRepository.existsByBarberId(barber.getId())) {
            return;
        }
        LocalTime workStart = LocalTime.of(8, 0);
        LocalTime workEnd = LocalTime.of(18, 0);
        LocalTime lunchStart = LocalTime.of(12, 0);
        LocalTime lunchEnd = LocalTime.of(13, 0);

        for (DayOfWeek day : DayOfWeek.values()) {
            BarberWeeklyHour hour = new BarberWeeklyHour();
            hour.setBarber(barber);
            hour.setDayOfWeek(day);
            boolean weekday = day != DayOfWeek.SUNDAY;
            hour.setActive(weekday);
            hour.setWorkStart(workStart);
            hour.setWorkEnd(workEnd);
            hour.setLunchStart(weekday ? lunchStart : null);
            hour.setLunchEnd(weekday ? lunchEnd : null);
            weeklyHourRepository.save(hour);
        }
    }

    public boolean overlapsLunch(BarberWeeklyHour day, LocalTime start, LocalTime end) {
        if (day.getLunchStart() == null || day.getLunchEnd() == null) {
            return false;
        }
        return start.isBefore(day.getLunchEnd()) && end.isAfter(day.getLunchStart());
    }

    public boolean withinWorkingHours(BarberWeeklyHour day, LocalTime start, LocalTime end) {
        return !start.isBefore(day.getWorkStart()) && !end.isAfter(day.getWorkEnd());
    }

    private Barber ensureBarber(Long barberId) {
        return barberRepository
                .findById(barberId)
                .orElseThrow(
                        () ->
                                new ResponseStatusException(
                                        HttpStatus.NOT_FOUND, "Barbeiro não encontrado"));
    }

    private void validateUniqueDays(List<WeeklyHourRequest> days) {
        EnumSet<DayOfWeek> seen = EnumSet.noneOf(DayOfWeek.class);
        for (WeeklyHourRequest day : days) {
            if (!seen.add(day.dayOfWeek())) {
                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST, "Dia da semana duplicado na grade");
            }
        }
    }

    private void validateDay(WeeklyHourRequest day) {
        if (!day.workEnd().isAfter(day.workStart())) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Horário de saída deve ser após o horário de entrada ("
                            + dayLabel(day.dayOfWeek())
                            + ")");
        }
        boolean hasLunchStart = day.lunchStart() != null;
        boolean hasLunchEnd = day.lunchEnd() != null;
        if (hasLunchStart != hasLunchEnd) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Informe início e fim do almoço (" + dayLabel(day.dayOfWeek()) + ")");
        }
        if (hasLunchStart) {
            if (!day.lunchEnd().isAfter(day.lunchStart())) {
                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Fim do almoço deve ser após o início ("
                                + dayLabel(day.dayOfWeek())
                                + ")");
            }
            if (day.lunchStart().isBefore(day.workStart())
                    || day.lunchEnd().isAfter(day.workEnd())) {
                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Almoço deve ficar dentro do expediente ("
                                + dayLabel(day.dayOfWeek())
                                + ")");
            }
        }
    }

    private WeeklyHourResponse toWeeklyResponse(BarberWeeklyHour hour) {
        return new WeeklyHourResponse(
                hour.getDayOfWeek(),
                hour.isActive(),
                hour.getWorkStart(),
                hour.getWorkEnd(),
                hour.getLunchStart(),
                hour.getLunchEnd());
    }

    private BlockedPeriodResponse toBlockResponse(BarberBlockedPeriod block) {
        return new BlockedPeriodResponse(
                block.getId(), block.getStartsAt(), block.getEndsAt(), block.getReason());
    }

    private static String blankToNull(String value) {
        if (value == null || value.isBlank()) {
            return null;
        }
        return value.trim();
    }

    private static String dayLabel(DayOfWeek day) {
        return switch (day) {
            case MONDAY -> "segunda";
            case TUESDAY -> "terça";
            case WEDNESDAY -> "quarta";
            case THURSDAY -> "quinta";
            case FRIDAY -> "sexta";
            case SATURDAY -> "sábado";
            case SUNDAY -> "domingo";
        };
    }
}
