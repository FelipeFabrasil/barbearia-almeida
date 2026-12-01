package com.barbeariaalmeida.service;

import com.barbeariaalmeida.config.BusinessProperties;
import com.barbeariaalmeida.dto.BookingDtos.AppointmentResponse;
import com.barbeariaalmeida.dto.BookingDtos.CreateAppointmentRequest;
import com.barbeariaalmeida.entity.Appointment;
import com.barbeariaalmeida.entity.AppointmentStatus;
import com.barbeariaalmeida.entity.Barber;
import com.barbeariaalmeida.entity.Client;
import com.barbeariaalmeida.entity.ServiceOffering;
import com.barbeariaalmeida.repository.AppointmentRepository;
import com.barbeariaalmeida.repository.BarberRepository;
import com.barbeariaalmeida.repository.ClientRepository;
import com.barbeariaalmeida.repository.ServiceOfferingRepository;
import java.time.DayOfWeek;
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
    private final BusinessProperties businessProperties;

    public AppointmentService(
            AppointmentRepository appointmentRepository,
            ClientRepository clientRepository,
            BarberRepository barberRepository,
            ServiceOfferingRepository serviceRepository,
            BusinessProperties businessProperties) {
        this.appointmentRepository = appointmentRepository;
        this.clientRepository = clientRepository;
        this.barberRepository = barberRepository;
        this.serviceRepository = serviceRepository;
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
        validateBusinessHours(startsAt, endsAt);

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

    @Transactional(readOnly = true)
    public List<AppointmentResponse> listBarberAgenda(
            Long barberId, LocalDate from, LocalDate to) {
        LocalDateTime start =
                LocalDateTime.of(from, LocalTime.of(businessProperties.getOpenHour(), 0));
        LocalDateTime end =
                LocalDateTime.of(to, LocalTime.of(businessProperties.getCloseHour(), 0));
        return appointmentRepository
                .findByBarberIdAndStatusAndStartsAtBetweenOrderByStartsAtAsc(
                        barberId, AppointmentStatus.SCHEDULED, start, end)
                .stream()
                .map(this::toResponse)
                .toList();
    }

    private void validateBusinessHours(LocalDateTime startsAt, LocalDateTime endsAt) {
        if (startsAt.getDayOfWeek() == DayOfWeek.SUNDAY) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Fechado aos domingos");
        }
        LocalTime open = LocalTime.of(businessProperties.getOpenHour(), 0);
        LocalTime close = LocalTime.of(businessProperties.getCloseHour(), 0);
        if (startsAt.toLocalTime().isBefore(open) || endsAt.toLocalTime().isAfter(close)) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "Fora do horário de funcionamento");
        }
        if (startsAt.getMinute() % businessProperties.getSlotMinutes() != 0) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Horário inválido para slot");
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
