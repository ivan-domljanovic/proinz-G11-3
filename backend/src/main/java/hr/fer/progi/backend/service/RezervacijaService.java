package hr.fer.progi.backend.service;

import hr.fer.progi.backend.dto.request.RezervacijaRequest;
import hr.fer.progi.backend.enums.Status;
import hr.fer.progi.backend.model.Rezervacija;

import java.util.List;

public interface RezervacijaService {
    Rezervacija rezerviraj(RezervacijaRequest request, Long korisnikId);

    Rezervacija azurirajRezervaciju(Long id, RezervacijaRequest request, Long korisnikId);

    void otkazi(Long id, Long korisnikId);

    void potvrdiAdmin(Long id);

    void otkaziAdmin(Long id);

    Rezervacija getRezervacija(Long id);

    Rezervacija dohvatiRezervaciju(Long id, Long korisnikId);

    List<Rezervacija> dohvatiSveKorisnikoveRezervacije(Long korisnikId);

    void realiziraj(Long id);

    List<Rezervacija> pretraziRezervacije(Long izletId, Long terminId, Status status);
}
