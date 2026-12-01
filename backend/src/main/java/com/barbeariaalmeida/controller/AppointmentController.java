package com.barbeariaalmeida.controller;

import com.barbeariaalmeida.dto.BookingDtos.AppointmentResponse;
import com.barbeariaalmeida.dto.BookingDtos.CreateAppointmentRequest;
import com.barbeariaalmeida.security.UserPrincipal;
import com.barbeariaalmeida.service.AppointmentService;
import jakarta.validation.Valid;
import java.util.List;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/appointments")
public class AppointmentController {

    private final AppointmentService appointmentService;

    public AppointmentController(AppointmentService appointmentService) {
        this.appointmentService = appointmentService;
    }

    @PostMapping
    public AppointmentResponse create(
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody CreateAppointmentRequest request) {
        return appointmentService.create(principal.getId(), request);
    }

    @GetMapping("/mine")
    public List<AppointmentResponse> mine(@AuthenticationPrincipal UserPrincipal principal) {
        return appointmentService.listMine(principal.getId());
    }

    @PostMapping("/{id}/cancel")
    public AppointmentResponse cancel(
            @AuthenticationPrincipal UserPrincipal principal, @PathVariable Long id) {
        return appointmentService.cancel(principal.getId(), id);
    }
}
