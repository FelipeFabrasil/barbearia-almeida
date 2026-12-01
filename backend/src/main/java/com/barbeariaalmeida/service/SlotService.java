package com.barbeariaalmeida.service;

import com.barbeariaalmeida.config.BusinessProperties;
import com.barbeariaalmeida.dto.BookingDtos.SlotResponse;
import com.barbeariaalmeida.entity.Appointment;
import com.barbeariaalmeida.entity.AppointmentStatus;
import com.barbeariaalmeida.entity.Barber;
import com.barbeariaalmeida.entity.ServiceOffering;
import com.barbeariaalmeida.repository.AppointmentRepository;
import com.barbeariaalmeida.repository.BarberRepository;
import com.barbeariaalmeida.repository.ServiceOfferingRepository;
import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

@Service
public class SlotService {

    private final BarberRepository barberRepository;
    private final ServiceOfferingRepository serviceRepository;
    private final AppointmentRepository appointmentRepository;
    private final BusinessProperties businessProperties;

    public SlotService(
            BarberRepository barberRepository,
            ServiceOfferingRepository serviceRepository,
            AppointmentRepository appointmentRepository,
            BusinessProperties businessProperties) {
        this.barberRepository = barberRepository;
        this.serviceRepository = serviceRepository;
        this.appointmentRepository = appointmentRepository;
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

        if (date.getDayOfWeek() == DayOfWeek.SUNDAY) {
            return List.of();
        }

        ZoneId zone = ZoneId.of(businessProperties.getTimezone());
        LocalDateTime dayStart =
                LocalDateTime.of(date, LocalTime.of(businessProperties.getOpenHour(), 0));
        LocalDateTime dayEnd =
                LocalDateTime.of(date, LocalTime.of(businessProperties.getCloseHour(), 0));

        List<Appointment> booked =
                appointmentRepository.findByBarberIdAndStatusAndStartsAtBetweenOrderByStartsAtAsc(
                        barber.getId(),
                        AppointmentStatus.SCHEDULED,
                        dayStart,
                        dayEnd.plusSeconds(1));

        List<SlotResponse> slots = new ArrayList<>();
        int step = businessProperties.getSlotMinutes();
        int duration = service.getDurationMinutes();
        LocalDateTime cursor = dayStart;
        LocalDateTime now = LocalDateTime.now(zone);

        while (!cursor.plusMinutes(duration).isAfter(dayEnd)) {
            LocalDateTime slotEnd = cursor.plusMinutes(duration);
            if (!cursor.isBefore(now) && !overlaps(cursor, slotEnd, booked)) {
                slots.add(new SlotResponse(cursor, slotEnd));
            }
            cursor = cursor.plusMinutes(step);
        }
        return slots;
    }

    private boolean overlaps(LocalDateTime start, LocalDateTime end, List<Appointment> booked) {
        for (Appointment appointment : booked) {
            if (start.isBefore(appointment.getEndsAt()) && end.isAfter(appointment.getStartsAt())) {
                return true;
            }
        }
        return false;
    }
}
