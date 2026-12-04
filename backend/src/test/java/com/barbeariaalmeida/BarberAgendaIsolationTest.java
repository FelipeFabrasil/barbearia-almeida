package com.barbeariaalmeida;

import static org.assertj.core.api.Assertions.assertThat;

import com.barbeariaalmeida.dto.BookingDtos.AgendaResponse;
import com.barbeariaalmeida.dto.BookingDtos.CreateAppointmentRequest;
import com.barbeariaalmeida.entity.Barber;
import com.barbeariaalmeida.entity.Client;
import com.barbeariaalmeida.entity.ServiceOffering;
import com.barbeariaalmeida.repository.AppointmentRepository;
import com.barbeariaalmeida.repository.BarberRepository;
import com.barbeariaalmeida.repository.ClientRepository;
import com.barbeariaalmeida.repository.ServiceOfferingRepository;
import com.barbeariaalmeida.service.AppointmentService;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.ActiveProfiles;

@SpringBootTest
@ActiveProfiles("test")
class BarberAgendaIsolationTest {

    @Autowired private AppointmentService appointmentService;
    @Autowired private AppointmentRepository appointmentRepository;
    @Autowired private BarberRepository barberRepository;
    @Autowired private ClientRepository clientRepository;
    @Autowired private ServiceOfferingRepository serviceRepository;
    @Autowired private PasswordEncoder passwordEncoder;

    @Test
    void agendasRemainSeparatePerBarber() {
        appointmentRepository.deleteAll();

        Barber wesley =
                barberRepository
                        .findByLoginNumber("1001")
                        .orElseThrow(() -> new IllegalStateException("Barbeiro Wesley ausente"));
        Barber bruno =
                barberRepository
                        .findByLoginNumber("1002")
                        .orElseThrow(() -> new IllegalStateException("Barbeiro Bruno ausente"));
        ServiceOffering corte =
                serviceRepository.findAll().stream()
                        .filter(s -> "CORTE".equals(s.getCode()))
                        .findFirst()
                        .orElseThrow(() -> new IllegalStateException("Serviço CORTE ausente"));

        Client client = new Client();
        client.setFullName("Cliente Isolamento");
        client.setPhone("11977776666");
        client.setPasswordHash(passwordEncoder.encode("senha123"));
        clientRepository.save(client);

        LocalDate day = nextWeekday();
        LocalDateTime slot = LocalDateTime.of(day, LocalTime.of(10, 0));

        appointmentService.create(
                client.getId(),
                new CreateAppointmentRequest(wesley.getId(), corte.getId(), slot));
        appointmentService.create(
                client.getId(),
                new CreateAppointmentRequest(bruno.getId(), corte.getId(), slot));

        AgendaResponse wesleyAgenda =
                appointmentService.getBarberAgenda(wesley.getId(), day, day);
        AgendaResponse brunoAgenda =
                appointmentService.getBarberAgenda(bruno.getId(), day, day);

        assertThat(wesleyAgenda.barberId()).isEqualTo(wesley.getId());
        assertThat(wesleyAgenda.barberName()).isEqualTo("Wesley");
        assertThat(wesleyAgenda.appointments()).hasSize(1);
        assertThat(wesleyAgenda.appointments().getFirst().barberId()).isEqualTo(wesley.getId());
        assertThat(wesleyAgenda.appointments())
                .noneMatch(item -> item.barberId().equals(bruno.getId()));

        assertThat(brunoAgenda.barberId()).isEqualTo(bruno.getId());
        assertThat(brunoAgenda.barberName()).isEqualTo("Bruno");
        assertThat(brunoAgenda.appointments()).hasSize(1);
        assertThat(brunoAgenda.appointments().getFirst().barberId()).isEqualTo(bruno.getId());
        assertThat(brunoAgenda.appointments())
                .noneMatch(item -> item.barberId().equals(wesley.getId()));
    }

    private static LocalDate nextWeekday() {
        LocalDate day = LocalDate.now().plusDays(1);
        while (day.getDayOfWeek().getValue() > 6) {
            day = day.plusDays(1);
        }
        return day;
    }
}
