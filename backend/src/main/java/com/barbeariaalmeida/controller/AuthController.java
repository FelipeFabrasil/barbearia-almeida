package com.barbeariaalmeida.controller;

import com.barbeariaalmeida.dto.AuthDtos.AuthResponse;
import com.barbeariaalmeida.dto.AuthDtos.BarberLoginRequest;
import com.barbeariaalmeida.dto.AuthDtos.LoginRequest;
import com.barbeariaalmeida.dto.AuthDtos.RegisterRequest;
import com.barbeariaalmeida.service.AuthService;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final AuthService authService;

    public AuthController(AuthService authService) {
        this.authService = authService;
    }

    @PostMapping("/register")
    public AuthResponse register(@Valid @RequestBody RegisterRequest request) {
        return authService.registerClient(request);
    }

    @PostMapping("/login")
    public AuthResponse login(@Valid @RequestBody LoginRequest request) {
        return authService.login(request);
    }

    /** Mantido para compatibilidade; o login unificado em {@code /login} cobre barbeiros. */
    @PostMapping("/barber/login")
    public AuthResponse barberLogin(@Valid @RequestBody BarberLoginRequest request) {
        return authService.loginBarber(request);
    }
}
