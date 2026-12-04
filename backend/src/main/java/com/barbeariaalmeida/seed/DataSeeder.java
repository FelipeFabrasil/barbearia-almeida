package com.barbeariaalmeida.seed;

import com.barbeariaalmeida.entity.Barber;
import com.barbeariaalmeida.entity.ServiceOffering;
import com.barbeariaalmeida.repository.BarberRepository;
import com.barbeariaalmeida.repository.ServiceOfferingRepository;
import com.barbeariaalmeida.service.BarberScheduleService;
import java.math.BigDecimal;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

@Component
public class DataSeeder implements CommandLineRunner {

    private final BarberRepository barberRepository;
    private final ServiceOfferingRepository serviceRepository;
    private final PasswordEncoder passwordEncoder;
    private final BarberScheduleService scheduleService;

    public DataSeeder(
            BarberRepository barberRepository,
            ServiceOfferingRepository serviceRepository,
            PasswordEncoder passwordEncoder,
            BarberScheduleService scheduleService) {
        this.barberRepository = barberRepository;
        this.serviceRepository = serviceRepository;
        this.passwordEncoder = passwordEncoder;
        this.scheduleService = scheduleService;
    }

    @Override
    public void run(String... args) {
        if (barberRepository.count() == 0) {
            seedBarber("Wesley", "1001", "barbeiro123");
            seedBarber("Bruno", "1002", "barbeiro123");
        } else {
            renameBarberIfNeeded("1001", "Wesley");
            renameBarberIfNeeded("1002", "Bruno");
        }
        for (Barber barber : barberRepository.findAll()) {
            scheduleService.ensureDefaultSchedule(barber);
        }
        if (serviceRepository.count() == 0) {
            seedService("CORTE", "Corte", 30, "45.00");
            seedService("BARBA", "Barba", 30, "35.00");
            seedService("CORTE_BARBA", "Corte + Barba", 60, "70.00");
        }
    }

    private void seedBarber(String name, String loginNumber, String password) {
        Barber barber = new Barber();
        barber.setName(name);
        barber.setLoginNumber(loginNumber);
        barber.setPasswordHash(passwordEncoder.encode(password));
        barber.setActive(true);
        barberRepository.save(barber);
    }

    private void renameBarberIfNeeded(String loginNumber, String name) {
        barberRepository
                .findByLoginNumber(loginNumber)
                .ifPresent(
                        barber -> {
                            if (!name.equals(barber.getName())) {
                                barber.setName(name);
                                barberRepository.save(barber);
                            }
                        });
    }

    private void seedService(String code, String name, int duration, String price) {
        ServiceOffering service = new ServiceOffering();
        service.setCode(code);
        service.setName(name);
        service.setDurationMinutes(duration);
        service.setPrice(new BigDecimal(price));
        serviceRepository.save(service);
    }
}
