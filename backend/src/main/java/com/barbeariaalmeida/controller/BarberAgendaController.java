package com.barbeariaalmeida.controller;

import com.barbeariaalmeida.dto.BookingDtos.AgendaResponse;
import com.barbeariaalmeida.security.UserPrincipal;
import com.barbeariaalmeida.service.AppointmentService;
import java.time.LocalDate;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/barber")
public class BarberAgendaController {

    private final AppointmentService appointmentService;

    public BarberAgendaController(AppointmentService appointmentService) {
        this.appointmentService = appointmentService;
    }

    @GetMapping("/agenda")
    public AgendaResponse agenda(
            @AuthenticationPrincipal UserPrincipal principal,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to) {
        // Sempre a agenda do barbeiro autenticado — nunca mistura com outros.
        return appointmentService.getBarberAgenda(principal.getId(), from, to);
    }
}
