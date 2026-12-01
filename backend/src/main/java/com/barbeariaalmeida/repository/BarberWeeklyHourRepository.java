package com.barbeariaalmeida.repository;

import com.barbeariaalmeida.entity.BarberWeeklyHour;
import java.time.DayOfWeek;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface BarberWeeklyHourRepository extends JpaRepository<BarberWeeklyHour, Long> {

    List<BarberWeeklyHour> findByBarberIdOrderByDayOfWeekAsc(Long barberId);

    Optional<BarberWeeklyHour> findByBarberIdAndDayOfWeek(Long barberId, DayOfWeek dayOfWeek);

    boolean existsByBarberId(Long barberId);

    void deleteByBarberId(Long barberId);
}
