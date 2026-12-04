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

    /** Códigos de barbeiro: 4–6 dígitos. Telefone de cliente: 8–20 dígitos. */
    static final int BARBER_LOGIN_MAX_DIGITS = 6;

    static final int CLIENT_PHONE_MIN_DIGITS = 8;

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
        String phone = normalizeDigits(request.phone());
        if (phone.length() < CLIENT_PHONE_MIN_DIGITS) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Telefone inválido");
        }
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

    /**
     * Login único numérico: código curto autentica barbeiro; telefone autentica cliente.
     */
    public AuthResponse login(LoginRequest request) {
        String digits = normalizeDigits(request.login());
        if (digits.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Credenciais inválidas");
        }
        if (digits.length() <= BARBER_LOGIN_MAX_DIGITS) {
            return loginBarber(new BarberLoginRequest(digits, request.password()));
        }
        return loginClient(digits, request.password());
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
        String loginNumber = normalizeDigits(request.loginNumber());
        Barber barber =
                barberRepository
                        .findByLoginNumber(loginNumber)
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
                        barber.getLoginNumber(),
                        barber.getName(),
                        barber.getPasswordHash(),
                        "BARBER");
        return toBarberResponse(principal);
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

    static String normalizeDigits(String value) {
        return value == null ? "" : value.replaceAll("\\D", "");
    }
}
