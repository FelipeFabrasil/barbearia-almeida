package com.barbeariaalmeida.service;

import com.barbeariaalmeida.config.BusinessProperties;
import com.barbeariaalmeida.dto.BookingDtos.SlotResponse;
import com.barbeariaalmeida.entity.Appointment;
import com.barbeariaalmeida.entity.AppointmentStatus;
import com.barbeariaalmeida.entity.Barber;
import com.barbeariaalmeida.entity.BarberBlockedPeriod;
import com.barbeariaalmeida.entity.BarberWeeklyHour;
import com.barbeariaalmeida.entity.ServiceOffering;
import com.barbeariaalmeida.repository.AppointmentRepository;
import com.barbeariaalmeida.repository.BarberRepository;
import com.barbeariaalmeida.repository.ServiceOfferingRepository;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

@Service
public class SlotService {

    private final BarberRepository barberRepository;
    private final ServiceOfferingRepository serviceRepository;
    private final AppointmentRepository appointmentRepository;
    private final BarberScheduleService scheduleService;
    private final BusinessProperties businessProperties;

    public SlotService(
            BarberRepository barberRepository,
            ServiceOfferingRepository serviceRepository,
            AppointmentRepository appointmentRepository,
            BarberScheduleService scheduleService,
            BusinessProperties businessProperties) {
        this.barberRepository = barberRepository;
        this.serviceRepository = serviceRepository;
        this.appointmentRepository = appointmentRepository;
        this.scheduleService = scheduleService;
        this.businessProperties = businessProperties;
    }

    public List<SlotResponse> listAvailableSlots(Long barberId, Long serviceId, LocalDate date) {
        Barber barber =
                barberRepository
                        .findById(barberId)
                        .filter(Barber::isActive)
                        .orElseThrow(
                                () ->
                                        new ResponseStatusException(
                                                HttpStatus.NOT_FOUND, "Barbeiro não encontrado"));
        ServiceOffering service =
                serviceRepository
                        .findById(serviceId)
                        .orElseThrow(
                                () ->
                                        new ResponseStatusException(
                                                HttpStatus.NOT_FOUND, "Serviço não encontrado"));

        Optional<BarberWeeklyHour> dayOpt =
                scheduleService.findActiveDay(barber.getId(), date.getDayOfWeek());
        if (dayOpt.isEmpty()) {
            return List.of();
        }
        BarberWeeklyHour day = dayOpt.get();

        LocalDateTime dayStart = LocalDateTime.of(date, day.getWorkStart());
        LocalDateTime dayEnd = LocalDateTime.of(date, day.getWorkEnd());

        List<Appointment> booked =
                appointmentRepository.findByBarberIdAndStatusAndStartsAtBetweenOrderByStartsAtAsc(
                        barber.getId(),
                        AppointmentStatus.SCHEDULED,
                        dayStart,
                        dayEnd.plusSeconds(1));

        List<BarberBlockedPeriod> blocks =
                scheduleService.findBlocksOverlapping(barber.getId(), dayStart, dayEnd);

        List<SlotResponse> slots = new ArrayList<>();
        int step = businessProperties.getSlotMinutes();
        int duration = service.getDurationMinutes();
        LocalDateTime cursor = dayStart;
        LocalDateTime now = LocalDateTime.now(ZoneId.of(businessProperties.getTimezone()));

        while (!cursor.plusMinutes(duration).isAfter(dayEnd)) {
            LocalDateTime slotEnd = cursor.plusMinutes(duration);
            LocalTime slotStartTime = cursor.toLocalTime();
            LocalTime slotEndTime = slotEnd.toLocalTime();

            boolean available =
                    !cursor.isBefore(now)
                            && scheduleService.withinWorkingHours(day, slotStartTime, slotEndTime)
                            && !scheduleService.overlapsLunch(day, slotStartTime, slotEndTime)
                            && !overlapsAppointments(cursor, slotEnd, booked)
                            && !overlapsBlocks(cursor, slotEnd, blocks);

            if (available) {
                slots.add(new SlotResponse(cursor, slotEnd));
            }
            cursor = cursor.plusMinutes(step);
        }
        return slots;
    }

    private boolean overlapsAppointments(
            LocalDateTime start, LocalDateTime end, List<Appointment> booked) {
        for (Appointment appointment : booked) {
            if (start.isBefore(appointment.getEndsAt()) && end.isAfter(appointment.getStartsAt())) {
                return true;
            }
        }
        return false;
    }

    private boolean overlapsBlocks(
            LocalDateTime start, LocalDateTime end, List<BarberBlockedPeriod> blocks) {
        for (BarberBlockedPeriod block : blocks) {
            if (start.isBefore(block.getEndsAt()) && end.isAfter(block.getStartsAt())) {
                return true;
            }
        }
        return false;
    }
}
