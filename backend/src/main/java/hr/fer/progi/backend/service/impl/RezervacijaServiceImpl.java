package hr.fer.progi.backend.service.impl;

import hr.fer.progi.backend.dto.request.RezervacijaRequest;
import hr.fer.progi.backend.enums.Status;
import hr.fer.progi.backend.exception.ResourceNotFoundException;
import hr.fer.progi.backend.model.DodatnaUsluga;
import hr.fer.progi.backend.model.Rezervacija;
import hr.fer.progi.backend.model.Termin;
import hr.fer.progi.backend.repository.RezervacijaRepository;
import hr.fer.progi.backend.repository.TerminRepository;
import hr.fer.progi.backend.service.*;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

@Service
@RequiredArgsConstructor
public class RezervacijaServiceImpl implements RezervacijaService {
    private final DodatnaUslugaService dodatnaUslugaService;
    private final KorisnikService korisnikService;
    private final TerminService terminService;
    private final RezervacijaRepository rezervacijaRepository;
    private final MailService mailService;
    private final TerminRepository terminRepository;

    private List<DodatnaUsluga> dohvatiDodatneUsluge(
            Termin termin, List<Long> dodatneUslugeId) {

        var dodatneUsluge = new ArrayList<DodatnaUsluga>();

        for (Long id : dodatneUslugeId) {
            var usluga = dodatnaUslugaService.getDodatnaUsluga(id);

            boolean pripadaIzletu = termin.getIzlet().getDodatneUsluge()
                    .stream()
                    .anyMatch(u -> u.getId().equals(id));

            if (!pripadaIzletu) {
                throw new IllegalArgumentException(
                        "Dodatna usluga ne pripada izletu odabranog termina");
            }

            dodatneUsluge.add(usluga);
        }

        return dodatneUsluge;
    }

    @Override
    @Transactional
    public Rezervacija rezerviraj(RezervacijaRequest request, Long korisnikId) {
        Rezervacija rezervacija;
        var korisnik = korisnikService.getKorisnik(korisnikId);
        var termin = terminRepository.findByIdForUpdate(request.terminId())
                .orElseThrow(() -> new ResourceNotFoundException("Termin s tim id ne postoji"));

        var dodatneUsluge = dohvatiDodatneUsluge(termin, request.dodatneUslugeId());
        if (termin.getDatumVrijeme().isBefore(LocalDateTime.now())) {
            throw new IllegalArgumentException("Termin je već prošao");
        }
        if (request.brojMjesta() > terminService.dohvatiBrojSlobodnihMjesta(termin)) {
            rezervacija = new Rezervacija(Status.ZAHTJEV, request.brojMjesta(), LocalDateTime.now(),
                    dodatneUsluge, korisnik, termin);
            return rezervacijaRepository.save(rezervacija);
        }
        rezervacija = new Rezervacija(Status.POTVRDENO, request.brojMjesta(), LocalDateTime.now(),
                dodatneUsluge, korisnik, termin);
        rezervacija = rezervacijaRepository.save(rezervacija);
        mailService.posaljiPotvrduRezervacije(rezervacija);
        return rezervacija;
    }

    @Override
    @Transactional
    public Rezervacija azurirajRezervaciju(Long id, RezervacijaRequest request, Long korisnikId) {
        var termin = zakljucajTerminRezervacije(id);
        var trenutnaRezervacija = dohvatiRezervaciju(id, korisnikId);
        provjeriAktivanTermin(termin);
        if (!termin.getId().equals(request.terminId())) {
            throw new IllegalArgumentException("Ne možete mijenjati termin rezervacije");
        }
        if (trenutnaRezervacija.getStatus().equals(
                Status.OTKAZANO) || trenutnaRezervacija.getStatus().equals(Status.REALIZIRANO)) {
            throw new IllegalStateException(
                    "Ne možete mijenjati rezervaciju koja je otkazana ili realizirana");
        }
        var noviBrojPotrebnihMjesta = trenutnaRezervacija.getStatus().equals(
                Status.POTVRDENO) ? request.brojMjesta() - trenutnaRezervacija.getBrojMjesta() : request.brojMjesta();
        var dodatneUsluge = dohvatiDodatneUsluge(termin, request.dodatneUslugeId());
        var brojSlobodnihMjesta = terminService.dohvatiBrojSlobodnihMjesta(termin);
        trenutnaRezervacija.setBrojMjesta(request.brojMjesta());
        trenutnaRezervacija.setDodatneUsluge(dodatneUsluge);

        if (noviBrojPotrebnihMjesta > brojSlobodnihMjesta) {
            trenutnaRezervacija.setStatus(Status.ZAHTJEV);
            return rezervacijaRepository.save(trenutnaRezervacija);
        }
        trenutnaRezervacija.setStatus(Status.POTVRDENO);
        trenutnaRezervacija = rezervacijaRepository.save(trenutnaRezervacija);
        potvrdiZahtjeve(termin.getId(), brojSlobodnihMjesta - noviBrojPotrebnihMjesta);
        mailService.posaljiPotvrduRezervacije(trenutnaRezervacija);
        return trenutnaRezervacija;
    }

    private Termin zakljucajTerminRezervacije(Long id) {
        return terminRepository.findByRezervacijaIdForUpdate(id)
                .orElseThrow(() -> new ResourceNotFoundException("Rezervacija ne postoji"));
    }

    private void provjeriAktivanTermin(Termin termin) {
        if (termin.isObrisan() || !termin.getDatumVrijeme().isAfter(LocalDateTime.now())) {
            throw new IllegalStateException("Termin je obrisan ili je već započeo");
        }
    }

    @Override
    @Transactional
    public void potvrdiAdmin(Long id) {
        var termin = zakljucajTerminRezervacije(id);
        var rezervacija = getRezervacija(id);
        provjeriAktivanTermin(termin);
        if (rezervacija.getStatus() != Status.ZAHTJEV) {
            throw new IllegalStateException("Potvrditi se može samo zahtjev na čekanju");
        }
        if (rezervacija.getBrojMjesta() > terminService.dohvatiBrojSlobodnihMjesta(termin)) {
            throw new IllegalStateException("Nema dovoljno slobodnih mjesta za potvrdu zahtjeva");
        }
        rezervacija.setStatus(Status.POTVRDENO);
        mailService.posaljiPotvrduRezervacije(rezervacija);
    }

    @Override
    @Transactional
    public void otkaziAdmin(Long id) {
        zakljucajTerminRezervacije(id);
        otkaziRezervaciju(getRezervacija(id));
    }

    @Override
    @Transactional
    public void otkazi(Long id, Long korisnikId) {
        zakljucajTerminRezervacije(id);
        otkaziRezervaciju(dohvatiRezervaciju(id, korisnikId));
    }

    private void otkaziRezervaciju(Rezervacija rezervacija) {
        var termin = rezervacija.getTermin();
        provjeriAktivanTermin(termin);
        if (rezervacija.getStatus() != Status.ZAHTJEV && rezervacija.getStatus() != Status.POTVRDENO) {
            throw new IllegalStateException("Rezervacija je već otkazana ili realizirana");
        }

        boolean oslobadaMjesta = rezervacija.getStatus() == Status.POTVRDENO;
        rezervacija.setStatus(Status.OTKAZANO);

        if (oslobadaMjesta) {
            rezervacijaRepository.flush();
            int slobodnaMjesta = terminService.dohvatiBrojSlobodnihMjesta(termin);

            if (slobodnaMjesta > 0) {
                potvrdiZahtjeve(termin.getId(), slobodnaMjesta);
            }
        }

        mailService.posaljiOtkazivanjeRezervacije(rezervacija);
    }

    private void potvrdiZahtjeve(Long terminId, int brojMjesta) {
        List<Rezervacija> rezervacije = rezervacijaRepository.dohvatiZahtjeveZaTermin(terminId);
        List<Rezervacija> potvrdeneRezervacije = new ArrayList<>();
        for (Rezervacija rezervacija : rezervacije) {
            if (rezervacija.getBrojMjesta() <= brojMjesta) {
                rezervacija.setStatus(Status.POTVRDENO);
                potvrdeneRezervacije.add(rezervacija);
                brojMjesta -= rezervacija.getBrojMjesta();
            }
            if (brojMjesta <= 0) {
                break;
            }
        }
        mailService.posaljiPotvrdeRezervacija(potvrdeneRezervacije);
    }

    @Override
    public Rezervacija getRezervacija(Long id) {
        return rezervacijaRepository.findById(id).orElseThrow(
                () -> new IllegalArgumentException("Rezervacija ne postoji"));
    }

    @Override
    public Rezervacija dohvatiRezervaciju(Long id, Long korisnikId) {
        var rezervacija = getRezervacija(id);
        var korisnik = korisnikService.getKorisnik(korisnikId);
        if (!rezervacija.getKorisnik().equals(korisnik)) {
            throw new IllegalArgumentException("Rezervacija ne pripada korisniku");
        }
        return rezervacija;
    }

    @Override
    public List<Rezervacija> dohvatiSveKorisnikoveRezervacije(Long korisnikId) {
        var korisnik = korisnikService.getKorisnik(korisnikId);
        return rezervacijaRepository.findByKorisnik(korisnik);
    }

    @Transactional
    @Override
    public void realiziraj(Long id) {
        var termin = zakljucajTerminRezervacije(id);
        var rezervacija = getRezervacija(id);

        if (rezervacija.getStatus() != Status.POTVRDENO) {
            throw new IllegalStateException("Rezervacija nije potvrdena.");
        }

        if (termin.getDatumVrijeme().plusMinutes(termin.getTrajanjeMinuta()).isAfter(
                LocalDateTime.now())) {
            throw new IllegalStateException("Termin jos nije zavrsio.");
        }

        rezervacija.setStatus(Status.REALIZIRANO);
        rezervacijaRepository.save(rezervacija);
    }

    @Override
    public List<Rezervacija> pretraziRezervacije(Long izletId, Long terminId, Status status) {
        return rezervacijaRepository.pretrazi(izletId, terminId, status);
    }
}
