package com.barbeariaalmeida.service;

import com.barbeariaalmeida.dto.AuthDtos.AuthResponse;
import com.barbeariaalmeida.dto.AuthDtos.BarberLoginRequest;
import com.barbeariaalmeida.dto.AuthDtos.LoginRequest;
import com.barbeariaalmeida.dto.AuthDtos.RegisterRequest;
import com.barbeariaalmeida.entity.Barber;
import com.barbeariaalmeida.entity.Client;
import com.barbeariaalmeida.repository.BarberRepository;
import com.barbeariaalmeida.repository.ClientRepository;
import com.barbeariaalmeida.security.JwtService;
import com.barbeariaalmeida.security.UserPrincipal;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
public class AuthService {

    private final ClientRepository clientRepository;
    private final BarberRepository barberRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;

    public AuthService(
            ClientRepository clientRepository,
            BarberRepository barberRepository,
            PasswordEncoder passwordEncoder,
            JwtService jwtService) {
        this.clientRepository = clientRepository;
        this.barberRepository = barberRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
    }

    @Transactional
    public AuthResponse registerClient(RegisterRequest request) {
        String phone = normalizePhone(request.phone());
        if (clientRepository.existsByPhone(phone)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Telefone já cadastrado");
        }
        Client client = new Client();
        client.setPhone(phone);
        client.setFullName(request.fullName().trim());
        client.setPasswordHash(passwordEncoder.encode(request.password()));
        clientRepository.save(client);

        UserPrincipal principal =
                new UserPrincipal(
                        client.getId(),
                        client.getPhone(),
                        client.getFullName(),
                        client.getPasswordHash(),
                        "CLIENT");
        return toClientResponse(principal);
    }

    /** Login único: e-mail autentica barbeiro; telefone autentica cliente. */
    public AuthResponse login(LoginRequest request) {
        String login = request.login().trim();
        if (looksLikeEmail(login)) {
            return loginBarber(new BarberLoginRequest(login, request.password()));
        }
        return loginClient(normalizePhone(login), request.password());
    }

    public AuthResponse loginClient(String phone, String password) {
        Client client =
                clientRepository
                        .findByPhone(phone)
                        .orElseThrow(
                                () ->
                                        new ResponseStatusException(
                                                HttpStatus.UNAUTHORIZED, "Credenciais inválidas"));
        if (!passwordEncoder.matches(password, client.getPasswordHash())) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Credenciais inválidas");
        }
        UserPrincipal principal =
                new UserPrincipal(
                        client.getId(),
                        client.getPhone(),
                        client.getFullName(),
                        client.getPasswordHash(),
                        "CLIENT");
        return toClientResponse(principal);
    }

    public AuthResponse loginBarber(BarberLoginRequest request) {
        String email = normalizeEmail(request.email());
        Barber barber =
                barberRepository
                        .findByEmailIgnoreCase(email)
                        .orElseThrow(
                                () ->
                                        new ResponseStatusException(
                                                HttpStatus.UNAUTHORIZED, "Credenciais inválidas"));
        if (!barber.isActive()
                || !passwordEncoder.matches(request.password(), barber.getPasswordHash())) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Credenciais inválidas");
        }
        UserPrincipal principal =
                new UserPrincipal(
                        barber.getId(),
                        barber.getEmail(),
                        barber.getName(),
                        barber.getPasswordHash(),
                        "BARBER");
        return toBarberResponse(principal);
    }

    static boolean looksLikeEmail(String value) {
        return value.indexOf('@') >= 0;
    }

    private AuthResponse toClientResponse(UserPrincipal principal) {
        return new AuthResponse(
                jwtService.generateToken(principal),
                principal.getRole(),
                principal.getId(),
                principal.getFullName(),
                principal.getUsername(),
                null);
    }

    private AuthResponse toBarberResponse(UserPrincipal principal) {
        return new AuthResponse(
                jwtService.generateToken(principal),
                principal.getRole(),
                principal.getId(),
                principal.getFullName(),
                null,
                principal.getUsername());
    }

    static String normalizePhone(String phone) {
        return phone.replaceAll("\\D", "");
    }

    static String normalizeEmail(String email) {
        return email.trim().toLowerCase();
    }
}
