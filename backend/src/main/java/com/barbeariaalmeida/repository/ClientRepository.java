package com.barbeariaalmeida.repository;

import com.barbeariaalmeida.entity.Client;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ClientRepository extends JpaRepository<Client, Long> {
    Optional<Client> findByPhone(String phone);
    boolean existsByPhone(String phone);
}
