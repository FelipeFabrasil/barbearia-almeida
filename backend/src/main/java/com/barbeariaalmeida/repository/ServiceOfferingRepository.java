package com.barbeariaalmeida.repository;

import com.barbeariaalmeida.entity.ServiceOffering;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ServiceOfferingRepository extends JpaRepository<ServiceOffering, Long> {
    Optional<ServiceOffering> findByCode(String code);
}
