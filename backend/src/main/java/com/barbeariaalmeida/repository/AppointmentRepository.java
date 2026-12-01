package com.barbeariaalmeida.repository;

import com.barbeariaalmeida.entity.Appointment;
import com.barbeariaalmeida.entity.AppointmentStatus;
import java.time.LocalDateTime;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface AppointmentRepository extends JpaRepository<Appointment, Long> {

    List<Appointment> findByClientIdAndStatusOrderByStartsAtAsc(Long clientId, AppointmentStatus status);

    List<Appointment> findByBarberIdAndStatusAndStartsAtBetweenOrderByStartsAtAsc(
            Long barberId, AppointmentStatus status, LocalDateTime from, LocalDateTime to);

    List<Appointment> findByBarberIdAndStatusInAndStartsAtBetweenOrderByStartsAtAsc(
            Long barberId,
            List<AppointmentStatus> statuses,
            LocalDateTime from,
            LocalDateTime to);

    @Query("""
            select a from Appointment a
            where a.barber.id = :barberId
              and a.status = :status
              and a.startsAt < :endsAt
              and a.endsAt > :startsAt
            """)
    List<Appointment> findOverlapping(
            @Param("barberId") Long barberId,
            @Param("status") AppointmentStatus status,
            @Param("startsAt") LocalDateTime startsAt,
            @Param("endsAt") LocalDateTime endsAt);
}
