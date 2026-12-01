package com.barbeariaalmeida.repository;

import com.barbeariaalmeida.entity.BarberBlockedPeriod;
import java.time.LocalDateTime;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface BarberBlockedPeriodRepository extends JpaRepository<BarberBlockedPeriod, Long> {

    @Query(
            """
            select b from BarberBlockedPeriod b
            where b.barber.id = :barberId
              and b.startsAt < :rangeEnd
              and b.endsAt > :rangeStart
            order by b.startsAt asc
            """)
    List<BarberBlockedPeriod> findOverlappingRange(
            @Param("barberId") Long barberId,
            @Param("rangeStart") LocalDateTime rangeStart,
            @Param("rangeEnd") LocalDateTime rangeEnd);
}
