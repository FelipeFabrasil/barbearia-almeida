package com.barbeariaalmeida.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import java.time.DayOfWeek;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.List;

public final class ScheduleDtos {

    private ScheduleDtos() {}

    public record WeeklyHourResponse(
            DayOfWeek dayOfWeek,
            boolean active,
            LocalTime workStart,
            LocalTime workEnd,
            LocalTime lunchStart,
            LocalTime lunchEnd) {}

    public record WeeklyHourRequest(
            @NotNull DayOfWeek dayOfWeek,
            boolean active,
            @NotNull LocalTime workStart,
            @NotNull LocalTime workEnd,
            LocalTime lunchStart,
            LocalTime lunchEnd) {}

    public record UpdateScheduleRequest(@NotEmpty @Valid List<WeeklyHourRequest> days) {}

    public record ScheduleResponse(List<WeeklyHourResponse> days) {}

    public record BlockedPeriodResponse(
            Long id, LocalDateTime startsAt, LocalDateTime endsAt, String reason) {}

    public record CreateBlockedPeriodRequest(
            @NotNull LocalDateTime startsAt, @NotNull LocalDateTime endsAt, String reason) {}

    public record BlockedPeriodsResponse(List<BlockedPeriodResponse> blocks) {}
}
