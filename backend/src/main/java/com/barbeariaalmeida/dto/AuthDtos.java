package com.barbeariaalmeida.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public final class AuthDtos {

    private AuthDtos() {}

    public record RegisterRequest(
            @NotBlank @Size(min = 8, max = 20) String phone,
            @NotBlank @Size(min = 3, max = 120) String fullName,
            @NotBlank @Size(min = 6, max = 72) String password) {}

    /**
     * Login unificado numérico: número curto (≤6) → barbeiro; telefone (≥8) → cliente.
     */
    public record LoginRequest(
            @NotBlank String login,
            @NotBlank String password) {}

    public record BarberLoginRequest(
            @NotBlank
                    @Pattern(regexp = "\\d{4,6}", message = "Número de login deve ter 4 a 6 dígitos")
                    String loginNumber,
            @NotBlank String password) {}

    public record AuthResponse(
            String token,
            String role,
            Long userId,
            String fullName,
            String phone,
            String loginNumber) {}
}
