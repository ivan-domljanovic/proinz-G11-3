package hr.fer.progi.backend.controller;

import hr.fer.progi.backend.dto.request.UlogaUpdateRequest;
import hr.fer.progi.backend.dto.response.AdminRezervacijaResponse;
import hr.fer.progi.backend.dto.response.KorisnikResponse;
import hr.fer.progi.backend.enums.Status;
import hr.fer.progi.backend.mapper.KorisnikMapper;
import hr.fer.progi.backend.mapper.RezervacijaMapper;
import hr.fer.progi.backend.service.KorisnikService;
import hr.fer.progi.backend.service.RezervacijaService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/admin")
@RequiredArgsConstructor
public class AdminController {

    private final KorisnikMapper korisnikMapper;
    private final KorisnikService korisnikService;
    private final RezervacijaService rezervacijaService;
    private final RezervacijaMapper rezervacijaMapper;

    @GetMapping("/korisnici")
    public ResponseEntity<List<KorisnikResponse>> dohvatiSve() {
        var data = korisnikService.dohvatiSveKorisnike();
        return ResponseEntity.ok(data.stream().map(korisnikMapper::toResponse).toList());
    }

    @GetMapping("/korisnici/{id}")
    public ResponseEntity<KorisnikResponse> dohvatiKorisnika(@PathVariable Long id) {
        var data = korisnikService.getKorisnik(id);
        return ResponseEntity.ok(korisnikMapper.toResponse(data));
    }

    @PostMapping("/korisnici/{id}/uloge")
    public ResponseEntity<KorisnikResponse> dohvatiKorisnika(@PathVariable Long id,
                                                             @Valid @RequestBody
                                                             UlogaUpdateRequest request) {
        var data = korisnikService.azurirajUlogeKorisniku(id, request);
        return ResponseEntity.ok(korisnikMapper.toResponse(data));
    }

    @PostMapping("/rezervacije/{id}/potvrdi")
    public ResponseEntity<Void> potvrdiRezervaciju(@PathVariable Long id) {
        rezervacijaService.potvrdiAdmin(id);
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/rezervacije/{id}/otkazi")
    public ResponseEntity<Void> otkaziRezervaciju(@PathVariable Long id) {
        rezervacijaService.otkaziAdmin(id);
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/rezervacije/{id}/realiziraj")
    public ResponseEntity<Void> realizirajRezervaciju(@PathVariable Long id) {
        rezervacijaService.realiziraj(id);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/rezervacije")
    public ResponseEntity<List<AdminRezervacijaResponse>> dohvatiRezervacije(
            @RequestParam(required = false) Long izletId,
            @RequestParam(required = false) Long terminId,
            @RequestParam(required = false) Status status) {
        var data = rezervacijaService.pretraziRezervacije(izletId, terminId, status);
        return ResponseEntity.ok(data.stream().map(rezervacijaMapper::toAdminResponse).toList());
    }
}
