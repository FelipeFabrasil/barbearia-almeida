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

        Barber almeida =
                barberRepository
                        .findByEmailIgnoreCase("almeida@barbeariaalmeida.com")
                        .orElseThrow(() -> new IllegalStateException("Barbeiro Almeida ausente"));
        Barber ricardo =
                barberRepository
                        .findByEmailIgnoreCase("ricardo@barbeariaalmeida.com")
                        .orElseThrow(() -> new IllegalStateException("Barbeiro Ricardo ausente"));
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
                new CreateAppointmentRequest(almeida.getId(), corte.getId(), slot));
        appointmentService.create(
                client.getId(),
                new CreateAppointmentRequest(ricardo.getId(), corte.getId(), slot));

        AgendaResponse almeidaAgenda =
                appointmentService.getBarberAgenda(almeida.getId(), day, day);
        AgendaResponse ricardoAgenda =
                appointmentService.getBarberAgenda(ricardo.getId(), day, day);

        assertThat(almeidaAgenda.barberId()).isEqualTo(almeida.getId());
        assertThat(almeidaAgenda.barberName()).isEqualTo("Almeida");
        assertThat(almeidaAgenda.appointments()).hasSize(1);
        assertThat(almeidaAgenda.appointments().getFirst().barberId()).isEqualTo(almeida.getId());
        assertThat(almeidaAgenda.appointments())
                .noneMatch(item -> item.barberId().equals(ricardo.getId()));

        assertThat(ricardoAgenda.barberId()).isEqualTo(ricardo.getId());
        assertThat(ricardoAgenda.barberName()).isEqualTo("Ricardo");
        assertThat(ricardoAgenda.appointments()).hasSize(1);
        assertThat(ricardoAgenda.appointments().getFirst().barberId()).isEqualTo(ricardo.getId());
        assertThat(ricardoAgenda.appointments())
                .noneMatch(item -> item.barberId().equals(almeida.getId()));
    }

    private static LocalDate nextWeekday() {
        LocalDate day = LocalDate.now().plusDays(1);
        while (day.getDayOfWeek().getValue() > 6) {
            day = day.plusDays(1);
        }
        return day;
    }
}
