package com.barbeariaalmeida.repository;

import com.barbeariaalmeida.entity.Barber;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface BarberRepository extends JpaRepository<Barber, Long> {
    List<Barber> findByActiveTrueOrderByNameAsc();

    Optional<Barber> findByLoginNumber(String loginNumber);
}
