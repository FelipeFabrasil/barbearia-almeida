package com.barbeariaalmeida.dto;

import jakarta.validation.constraints.NotNull;
import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

public final class BookingDtos {

    private BookingDtos() {}

    public record BarberResponse(Long id, String name) {}

    public record ServiceResponse(
            Long id, String code, String name, int durationMinutes, BigDecimal price) {}

    public record SlotResponse(LocalDateTime startsAt, LocalDateTime endsAt) {}

    public record CreateAppointmentRequest(
            @NotNull Long barberId,
            @NotNull Long serviceId,
            @NotNull LocalDateTime startsAt) {}

    public record AppointmentResponse(
            Long id,
            Long barberId,
            String barberName,
            Long serviceId,
            String serviceName,
            LocalDateTime startsAt,
            LocalDateTime endsAt,
            String status,
            String clientName,
            String clientPhone) {}

    public record AgendaResponse(
            Long barberId, String barberName, List<AppointmentResponse> appointments) {}
}
