package hr.fer.progi.backend.controller;

import hr.fer.progi.backend.dto.response.DodatnaUslugaStatistikaResponse;
import hr.fer.progi.backend.dto.response.IzletStatistikaResponse;
import hr.fer.progi.backend.dto.response.TerminStatistikaResponse;
import hr.fer.progi.backend.dto.response.VodicStatistikaResponse;
import hr.fer.progi.backend.service.StatistikaService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/statistika")
@RequiredArgsConstructor
public class StatistikaController {

    private final StatistikaService statistikaService;

    @GetMapping("/dodatne-usluge")
    public ResponseEntity<List<DodatnaUslugaStatistikaResponse>> dohvatiStatistikuSvihDodatnihUslugaSortiranoPoPopularnostiSilazno() {
        return ResponseEntity.ok(
                statistikaService.dohvatiStatistikuSvihDodatnihUslugaSortiranoPoPopularnostiSilazno());
    }

    @GetMapping("/dodatne-usluge/{id}")
    public ResponseEntity<DodatnaUslugaStatistikaResponse> dohvatiStatistikuDodatneUsluge(
            @PathVariable Long id
    ) {
        return ResponseEntity.ok(statistikaService.dohvatiStatistikuDodatneUsluge(id));
    }

    @GetMapping("/izleti")
    public ResponseEntity<List<IzletStatistikaResponse>> dohvatiStatistikuSvihIzletaSortiranoPoPopularnostiSilazno() {
        return ResponseEntity.ok(
                statistikaService.dohvatiStatistikuSvihIzletaSortiranoPoPopularnostiSilazno());
    }

    @GetMapping("/izleti/{id}")
    public ResponseEntity<IzletStatistikaResponse> dohvatiStatistikuIzleta(
            @PathVariable Long id
    ) {
        return ResponseEntity.ok(statistikaService.dohvatiStatistikuIzleta(id));
    }

    @GetMapping("/termini")
    public ResponseEntity<List<TerminStatistikaResponse>> dohvatiStatistikuSvihTerminaSortiranoPoPopularnostiSilazno() {
        return ResponseEntity.ok(
                statistikaService.dohvatiStatistikuSvihTerminaSortiranoPoPopularnostiSilazno());
    }

    @GetMapping("/termini/{id}")
    public ResponseEntity<TerminStatistikaResponse> dohvatiStatistikuTermina(
            @PathVariable Long id
    ) {
        return ResponseEntity.ok(statistikaService.dohvatiStatistikuTermina(id));
    }

    @GetMapping("/vodici")
    public ResponseEntity<List<VodicStatistikaResponse>> dohvatiStatistikuSvihVodicaSortiranoPoOcjeniSilazno() {
        return ResponseEntity.ok(
                statistikaService.dohvatiStatistikuSvihVodicaSortiranoPoOcjeniSilazno());
    }

    @GetMapping("/vodici/{id}")
    public ResponseEntity<VodicStatistikaResponse> dohvatiStatistikuVodica(
            @PathVariable Long id
    ) {
        return ResponseEntity.ok(statistikaService.dohvatiStatistikuVodica(id));
    }
}