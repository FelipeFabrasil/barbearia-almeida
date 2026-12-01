package com.barbeariaalmeida.controller;

import com.barbeariaalmeida.dto.ScheduleDtos.BlockedPeriodResponse;
import com.barbeariaalmeida.dto.ScheduleDtos.BlockedPeriodsResponse;
import com.barbeariaalmeida.dto.ScheduleDtos.CreateBlockedPeriodRequest;
import com.barbeariaalmeida.dto.ScheduleDtos.ScheduleResponse;
import com.barbeariaalmeida.dto.ScheduleDtos.UpdateScheduleRequest;
import com.barbeariaalmeida.security.UserPrincipal;
import com.barbeariaalmeida.service.BarberScheduleService;
import jakarta.validation.Valid;
import java.time.LocalDate;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/barber")
public class BarberScheduleController {

    private final BarberScheduleService scheduleService;

    public BarberScheduleController(BarberScheduleService scheduleService) {
        this.scheduleService = scheduleService;
    }

    @GetMapping("/schedule")
    public ScheduleResponse getSchedule(@AuthenticationPrincipal UserPrincipal principal) {
        return new ScheduleResponse(scheduleService.getSchedule(principal.getId()));
    }

    @PutMapping("/schedule")
    public ScheduleResponse updateSchedule(
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody UpdateScheduleRequest request) {
        return new ScheduleResponse(scheduleService.updateSchedule(principal.getId(), request));
    }

    @GetMapping("/blocks")
    public BlockedPeriodsResponse listBlocks(
            @AuthenticationPrincipal UserPrincipal principal,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to) {
        return new BlockedPeriodsResponse(
                scheduleService.listBlocks(principal.getId(), from, to));
    }

    @PostMapping("/blocks")
    @ResponseStatus(HttpStatus.CREATED)
    public BlockedPeriodResponse createBlock(
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody CreateBlockedPeriodRequest request) {
        return scheduleService.createBlock(principal.getId(), request);
    }

    @DeleteMapping("/blocks/{blockId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteBlock(
            @AuthenticationPrincipal UserPrincipal principal, @PathVariable Long blockId) {
        scheduleService.deleteBlock(principal.getId(), blockId);
    }
}
