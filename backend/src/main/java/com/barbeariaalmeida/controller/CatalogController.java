package com.barbeariaalmeida.controller;

import com.barbeariaalmeida.dto.BookingDtos.BarberResponse;
import com.barbeariaalmeida.dto.BookingDtos.ServiceResponse;
import com.barbeariaalmeida.dto.BookingDtos.SlotResponse;
import com.barbeariaalmeida.entity.Barber;
import com.barbeariaalmeida.repository.BarberRepository;
import com.barbeariaalmeida.repository.ServiceOfferingRepository;
import com.barbeariaalmeida.service.SlotService;
import java.time.LocalDate;
import java.util.List;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api")
public class CatalogController {

    private final BarberRepository barberRepository;
    private final ServiceOfferingRepository serviceRepository;
    private final SlotService slotService;

    public CatalogController(
            BarberRepository barberRepository,
            ServiceOfferingRepository serviceRepository,
            SlotService slotService) {
        this.barberRepository = barberRepository;
        this.serviceRepository = serviceRepository;
        this.slotService = slotService;
    }

    @GetMapping("/barbers")
    public List<BarberResponse> listBarbers() {
        return barberRepository.findByActiveTrueOrderByNameAsc().stream()
                .map(b -> new BarberResponse(b.getId(), b.getName()))
                .toList();
    }

    @GetMapping("/barbers/{barberId}")
    public BarberResponse getBarber(@PathVariable Long barberId) {
        Barber barber =
                barberRepository
                        .findById(barberId)
                        .filter(Barber::isActive)
                        .orElseThrow(
                                () ->
                                        new ResponseStatusException(
                                                HttpStatus.NOT_FOUND, "Barbeiro não encontrado"));
        return new BarberResponse(barber.getId(), barber.getName());
    }

    @GetMapping("/services")
    public List<ServiceResponse> listServices() {
        return serviceRepository.findAll().stream()
                .map(
                        s ->
                                new ServiceResponse(
                                        s.getId(),
                                        s.getCode(),
                                        s.getName(),
                                        s.getDurationMinutes(),
                                        s.getPrice()))
                .toList();
    }

    @GetMapping("/barbers/{barberId}/slots")
    public List<SlotResponse> listSlots(
            @PathVariable Long barberId,
            @RequestParam Long serviceId,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date) {
        return slotService.listAvailableSlots(barberId, serviceId, date);
    }
}
