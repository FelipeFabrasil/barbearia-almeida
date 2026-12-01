package com.barbeariaalmeida.service;

import com.barbeariaalmeida.config.BusinessProperties;
import com.barbeariaalmeida.dto.BookingDtos.AgendaResponse;
import com.barbeariaalmeida.dto.BookingDtos.AppointmentResponse;
import com.barbeariaalmeida.dto.BookingDtos.CreateAppointmentRequest;
import com.barbeariaalmeida.entity.Appointment;
import com.barbeariaalmeida.entity.AppointmentStatus;
import com.barbeariaalmeida.entity.Barber;
import com.barbeariaalmeida.entity.BarberBlockedPeriod;
import com.barbeariaalmeida.entity.BarberWeeklyHour;
import com.barbeariaalmeida.entity.Client;
import com.barbeariaalmeida.entity.ServiceOffering;
import com.barbeariaalmeida.repository.AppointmentRepository;
import com.barbeariaalmeida.repository.BarberRepository;
import com.barbeariaalmeida.repository.ClientRepository;
import com.barbeariaalmeida.repository.ServiceOfferingRepository;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
public class AppointmentService {

    private final AppointmentRepository appointmentRepository;
    private final ClientRepository clientRepository;
    private final BarberRepository barberRepository;
    private final ServiceOfferingRepository serviceRepository;
    private final BarberScheduleService scheduleService;
    private final BusinessProperties businessProperties;

    public AppointmentService(
            AppointmentRepository appointmentRepository,
            ClientRepository clientRepository,
            BarberRepository barberRepository,
            ServiceOfferingRepository serviceRepository,
            BarberScheduleService scheduleService,
            BusinessProperties businessProperties) {
        this.appointmentRepository = appointmentRepository;
        this.clientRepository = clientRepository;
        this.barberRepository = barberRepository;
        this.serviceRepository = serviceRepository;
        this.scheduleService = scheduleService;
        this.businessProperties = businessProperties;
    }

    @Transactional
    public AppointmentResponse create(Long clientId, CreateAppointmentRequest request) {
        Client client =
                clientRepository
                        .findById(clientId)
                        .orElseThrow(
                                () ->
                                        new ResponseStatusException(
                                                HttpStatus.NOT_FOUND, "Cliente não encontrado"));
        Barber barber =
                barberRepository
                        .findById(request.barberId())
                        .filter(Barber::isActive)
                        .orElseThrow(
                                () ->
                                        new ResponseStatusException(
                                                HttpStatus.NOT_FOUND, "Barbeiro não encontrado"));
        ServiceOffering service =
                serviceRepository
                        .findById(request.serviceId())
                        .orElseThrow(
                                () ->
                                        new ResponseStatusException(
                                                HttpStatus.NOT_FOUND, "Serviço não encontrado"));

        LocalDateTime startsAt = request.startsAt();
        LocalDateTime endsAt = startsAt.plusMinutes(service.getDurationMinutes());
        validateAvailability(barber.getId(), startsAt, endsAt);

        List<Appointment> overlapping =
                appointmentRepository.findOverlapping(
                        barber.getId(), AppointmentStatus.SCHEDULED, startsAt, endsAt);
        if (!overlapping.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Horário indisponível");
        }

        Appointment appointment = new Appointment();
        appointment.setClient(client);
        appointment.setBarber(barber);
        appointment.setService(service);
        appointment.setStartsAt(startsAt);
        appointment.setEndsAt(endsAt);
        appointment.setStatus(AppointmentStatus.SCHEDULED);
        appointmentRepository.save(appointment);
        return toResponse(appointment);
    }

    @Transactional
    public AppointmentResponse cancel(Long clientId, Long appointmentId) {
        Appointment appointment =
                appointmentRepository
                        .findById(appointmentId)
                        .orElseThrow(
                                () ->
                                        new ResponseStatusException(
                                                HttpStatus.NOT_FOUND, "Agendamento não encontrado"));
        if (!appointment.getClient().getId().equals(clientId)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Agendamento de outro cliente");
        }
        if (appointment.getStatus() == AppointmentStatus.CANCELLED) {
            return toResponse(appointment);
        }
        appointment.setStatus(AppointmentStatus.CANCELLED);
        return toResponse(appointment);
    }

    @Transactional(readOnly = true)
    public List<AppointmentResponse> listMine(Long clientId) {
        return appointmentRepository
                .findByClientIdAndStatusOrderByStartsAtAsc(clientId, AppointmentStatus.SCHEDULED)
                .stream()
                .map(this::toResponse)
                .toList();
    }

    @Transactional
    public AppointmentResponse markCompleted(Long barberId, Long appointmentId) {
        Appointment appointment =
                appointmentRepository
                        .findById(appointmentId)
                        .orElseThrow(
                                () ->
                                        new ResponseStatusException(
                                                HttpStatus.NOT_FOUND, "Agendamento não encontrado"));
        if (!appointment.getBarber().getId().equals(barberId)) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN, "Agendamento de outro barbeiro");
        }
        if (appointment.getStatus() == AppointmentStatus.CANCELLED) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "Agendamento cancelado não pode ser atendido");
        }
        if (appointment.getStatus() == AppointmentStatus.COMPLETED) {
            return toResponse(appointment);
        }
        appointment.setStatus(AppointmentStatus.COMPLETED);
        return toResponse(appointment);
    }

    @Transactional
    public AppointmentResponse reopenScheduled(Long barberId, Long appointmentId) {
        Appointment appointment =
                appointmentRepository
                        .findById(appointmentId)
                        .orElseThrow(
                                () ->
                                        new ResponseStatusException(
                                                HttpStatus.NOT_FOUND, "Agendamento não encontrado"));
        if (!appointment.getBarber().getId().equals(barberId)) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN, "Agendamento de outro barbeiro");
        }
        if (appointment.getStatus() != AppointmentStatus.COMPLETED) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "Só é possível reabrir atendimentos concluídos");
        }
        appointment.setStatus(AppointmentStatus.SCHEDULED);
        return toResponse(appointment);
    }

    @Transactional(readOnly = true)
    public AgendaResponse getBarberAgenda(Long barberId, LocalDate from, LocalDate to) {
        Barber barber =
                barberRepository
                        .findById(barberId)
                        .orElseThrow(
                                () ->
                                        new ResponseStatusException(
                                                HttpStatus.NOT_FOUND, "Barbeiro não encontrado"));
        LocalDateTime start = from.atStartOfDay();
        LocalDateTime end = to.plusDays(1).atStartOfDay();
        List<AppointmentResponse> appointments =
                appointmentRepository
                        .findByBarberIdAndStatusInAndStartsAtBetweenOrderByStartsAtAsc(
                                barber.getId(),
                                List.of(AppointmentStatus.SCHEDULED, AppointmentStatus.COMPLETED),
                                start,
                                end)
                        .stream()
                        .map(this::toResponse)
                        .toList();
        return new AgendaResponse(barber.getId(), barber.getName(), appointments);
    }

    @Transactional(readOnly = true)
    public List<AppointmentResponse> listBarberAgenda(
            Long barberId, LocalDate from, LocalDate to) {
        return getBarberAgenda(barberId, from, to).appointments();
    }

    private void validateAvailability(Long barberId, LocalDateTime startsAt, LocalDateTime endsAt) {
        if (startsAt.getMinute() % businessProperties.getSlotMinutes() != 0) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Horário inválido para slot");
        }
        if (!endsAt.toLocalDate().equals(startsAt.toLocalDate())) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "Agendamento deve caber no mesmo dia");
        }

        BarberWeeklyHour day =
                scheduleService
                        .findActiveDay(barberId, startsAt.getDayOfWeek())
                        .orElseThrow(
                                () ->
                                        new ResponseStatusException(
                                                HttpStatus.BAD_REQUEST,
                                                "Barbeiro não atende neste dia"));

        LocalTime startTime = startsAt.toLocalTime();
        LocalTime endTime = endsAt.toLocalTime();

        if (!scheduleService.withinWorkingHours(day, startTime, endTime)) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "Fora do horário de funcionamento do barbeiro");
        }
        if (scheduleService.overlapsLunch(day, startTime, endTime)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Horário de almoço");
        }

        List<BarberBlockedPeriod> blocks =
                scheduleService.findBlocksOverlapping(barberId, startsAt, endsAt);
        if (!blocks.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Horário bloqueado pelo barbeiro");
        }
    }

    private AppointmentResponse toResponse(Appointment appointment) {
        return new AppointmentResponse(
                appointment.getId(),
                appointment.getBarber().getId(),
                appointment.getBarber().getName(),
                appointment.getService().getId(),
                appointment.getService().getName(),
                appointment.getStartsAt(),
                appointment.getEndsAt(),
                appointment.getStatus().name(),
                appointment.getClient().getFullName(),
                appointment.getClient().getPhone());
    }
}
