package hr.fer.progi.backend.service.impl;

import hr.fer.progi.backend.dto.request.*;
import hr.fer.progi.backend.dto.response.TerminStatistikaResponse;
import hr.fer.progi.backend.enums.Uloga;
import hr.fer.progi.backend.exception.ResourceNotFoundException;
import hr.fer.progi.backend.exception.ResursAlreadyAllocatedException;
import hr.fer.progi.backend.model.Korisnik;
import hr.fer.progi.backend.model.Resurs;
import hr.fer.progi.backend.model.Termin;
import hr.fer.progi.backend.model.TerminResurs;
import hr.fer.progi.backend.repository.KorisnikRepository;
import hr.fer.progi.backend.repository.TerminRepository;
import hr.fer.progi.backend.repository.TerminResursRepository;
import hr.fer.progi.backend.service.IzletService;
import hr.fer.progi.backend.service.KorisnikService;
import hr.fer.progi.backend.service.ResursService;
import hr.fer.progi.backend.service.TerminService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.*;

@Service
@RequiredArgsConstructor
public class TerminServiceImpl implements TerminService {

    private final TerminRepository terminRepository;
    private final TerminResursRepository terminResursRepository;
    private final IzletService izletService;
    private final ResursService resursService;
    private final KorisnikService korisnikService;
    private final KorisnikRepository korisnikRepository;

    @Override
    public Integer dohvatiBrojSlobodnihMjesta(Termin termin) {
        return terminRepository.getNumberOfAvailableSpots(termin);
    }

    @Override
    public Termin getTermin(Long id) {
        return terminRepository.findByIdAndObrisanFalse(id).orElseThrow(
                () -> new ResourceNotFoundException("Termin s tim id ne postoji"));
    }

    @Override
    public Termin dohvatiTerminZaUpravljanje(Long id, Long korisnikId) {
        var termin = getTermin(id);
        izletService.provjeriOrganizatora(termin.getIzlet(), korisnikId);
        return termin;
    }

    private Termin getTerminForUpdate(Long id, Long korisnikId) {
        var termin = terminRepository.findByIdForUpdate(id)
                .orElseThrow(() -> new ResourceNotFoundException("Termin s tim id ne postoji"));
        izletService.provjeriOrganizatora(termin.getIzlet(), korisnikId);
        return termin;
    }

    @Override
    public List<Termin> dohvatiSveTermine(Long korisnikId) {
        var korisnik = korisnikService.getKorisnik(korisnikId);
        return korisnik.getUloge().contains(Uloga.ADMINISTRATOR)
                ? terminRepository.findAllByObrisanFalse()
                : terminRepository.findAllByIzlet_Organizator_IdAndObrisanFalse(korisnikId);
    }

    @Override
    @Transactional
    public Termin kreirajTermin(TerminCreateRequest request, Long korisnikId) {
        var izlet = izletService.getIzletForUpdate(request.izletId(), korisnikId);

        var vodici = provjeriDodjeluVodica(request.vodici(), request.potrebanBrojVodica(),
                null, request.datumVrijeme(), request.trajanjeMinuta());

        var termin = new Termin(request.datumVrijeme(), request.kapacitet(),
                request.mjestoPolaska(), request.cijena(), request.potrebanBrojVodica(),
                request.trajanjeMinuta(), izlet);
        termin.setVodici(new HashSet<>(vodici));

        return terminRepository.save(termin);
    }

    @Override
    @Transactional
    public Termin azurirajTermin(Long id, TerminUpdateRequest request, Long korisnikId) {
        var termin = getTerminForUpdate(id, korisnikId);

        int zauzetaMjesta = termin.getKapacitet() - dohvatiBrojSlobodnihMjesta(termin);
        if (request.kapacitet() < zauzetaMjesta) {
            throw new IllegalArgumentException(
                    "Kapacitet ne može biti manji od broja zauzetih mjesta"
            );
        }

        var ids = request.vodici() == null
                ? termin.getVodici().stream().map(Korisnik::getId).toList()
                : request.vodici();
        var vodici = provjeriDodjeluVodica(ids, request.potrebanBrojVodica(),
                id, request.datumVrijeme(), request.trajanjeMinuta());

        termin.setCijena(request.cijena());
        termin.setDatumVrijeme(request.datumVrijeme());
        termin.setKapacitet(request.kapacitet());
        termin.setMjestoPolaska(request.mjestoPolaska());
        termin.setTrajanjeMinuta(request.trajanjeMinuta());
        termin.setPotrebanBrojVodica(request.potrebanBrojVodica());

        if (request.vodici() != null) {
            termin.setVodici(new HashSet<>(vodici));
        }

        for (var dodjela : termin.getResursi()) {
            provjeriRaspolozivostResursa(
                    termin,
                    dodjela.getResurs(),
                    dodjela.getKolicina()
            );
        }

        return termin;
    }

    @Override
    @Transactional
    public void obrisiTermin(Long id, Long korisnikId) {
        var termin = getTerminForUpdate(id, korisnikId);

        termin.obrisi();
    }

    @Override
    @Transactional
    public Termin postaviVodice(Long id, TerminSetVodiciRequest request, Long korisnikId) {
        if (request.vodici() == null)
            throw new IllegalArgumentException("Nema polja za vodice");

        var termin = getTerminForUpdate(id, korisnikId);
        var vodici = provjeriDodjeluVodica(request.vodici(), termin.getPotrebanBrojVodica(),
                id, termin.getDatumVrijeme(), termin.getTrajanjeMinuta());
        termin.setVodici(new HashSet<>(vodici));

        return termin;
    }

    @Override
    public List<TerminResurs> dohvatiSveResurseTermina(Long id, Long korisnikId) {
        var termin = dohvatiTerminZaUpravljanje(id, korisnikId);

        return terminResursRepository.findAllByTermin_Id(termin.getId());
    }

    @Override
    @Transactional
    public void makniResursTerminu(Long terminId, Long resursId, Long korisnikId) {
        getTerminForUpdate(terminId, korisnikId);

        var terminResurs = terminResursRepository
                .findByTermin_IdAndResurs_Id(terminId, resursId)
                .orElseThrow(
                        () -> new ResourceNotFoundException("Taj resurs nije dodijeljen terminu"));
        terminResursRepository.delete(terminResurs);
    }

    @Override
    @Transactional
    public TerminResurs dodijeliResursTerminu(Long id, TerminResursSetRequest request, Long korisnikId) {
        Long resursId = request.resursId();
        var termin = getTerminForUpdate(id, korisnikId);
        var resurs = resursService.getResurs(resursId);

        if (terminResursRepository
                .findByTermin_IdAndResurs_Id(id, resursId)
                .isPresent()) {
            throw new ResursAlreadyAllocatedException(
                    "Resurs je vec dodijeljen tom terminu");
        }

        provjeriRaspolozivostResursa(termin, resurs, request.kolicina());

        var terminResurs = new TerminResurs(termin, resurs, request.kolicina());
        return (terminResursRepository.save(terminResurs));
    }

    @Override
    @Transactional
    public TerminResurs azurirajKolicinuResursaTerminu(
            Long terminId,
            Long resursId,
            TerminResursUpdateRequest request, Long korisnikId) {
        getTerminForUpdate(terminId, korisnikId);

        var terminResurs = terminResursRepository
                .findByTermin_IdAndResurs_Id(terminId, resursId)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Taj resurs nije dodijeljen tom terminu"));

        if (request.kolicina() > terminResurs.getResurs().getKolicina()) {
            throw new IllegalArgumentException(
                    "Količina dodjele ne može biti veća od ukupne zalihe resursa"
            );
        }

        provjeriRaspolozivostResursa(terminResurs.getTermin(), terminResurs.getResurs(),
                request.kolicina());

        terminResurs.setKolicina(request.kolicina());

        return terminResurs;
    }

    private Set<Korisnik> provjeriDodjeluVodica(
            List<Long> vodicIds, int potrebanBroj, Long terminId, LocalDateTime pocetak,
            int trajanjeMinuta) {
        var ids = new HashSet<>(vodicIds);
        if (ids.size() > potrebanBroj) {
            throw new IllegalArgumentException(
                    "Broj dodijeljenih vodiča ne može biti veći od potrebnog broja");
        }
        if (ids.isEmpty()) {
            return Set.of();
        }

        // Zaključavanje vodiča sprječava istodobnu dodjelu preklapajućim terminima.
        var vodici = korisnikRepository.findVodiciForUpdate(ids);
        if (vodici.size() != ids.size()) {
            throw new ResourceNotFoundException("Jedan ili više vodiča ne postoji");
        }
        if (vodici.stream().anyMatch(vodic -> !vodic.getUloge().contains(Uloga.VODIC))) {
            throw new IllegalArgumentException("Jedan ili više korisnika nisu vodiči");
        }

        if (trajanjeMinuta > 0) {
            var kraj = pocetak.plusMinutes(trajanjeMinuta);
            var drugiTermini = terminRepository.pronadiTermineVodicaPrijeKraja(ids, terminId, kraj);
            if (drugiTermini.stream().anyMatch(drugi ->
                    drugi.getDatumVrijeme().plusMinutes(drugi.getTrajanjeMinuta()).isAfter(
                            pocetak))) {
                throw new IllegalArgumentException(
                        "Najmanje jedan odabrani vodič već je dodijeljen terminu koji se vremenski preklapa");
            }
        }
        return vodici;
    }

    private void provjeriRaspolozivostResursa(Termin termin, Resurs resurs, int kolicina) {
        if (kolicina > resurs.getKolicina()) {
            throw new IllegalArgumentException("Količina dodjele prelazi ukupnu zalihu resursa");
        }

        var pocetak = termin.getDatumVrijeme();
        var kraj = pocetak.plusMinutes(termin.getTrajanjeMinuta());
        var promjene = new TreeMap<LocalDateTime, Long>();

        var dodjele = terminResursRepository.findAllByResurs_IdAndTermin_IdNot(
                resurs.getId(), termin.getId()
        );

        for (var dodjela : dodjele) {
            var drugi = dodjela.getTermin();
            if (drugi.isObrisan()) continue;
            var drugiPocetak = drugi.getDatumVrijeme();
            var drugiKraj = drugiPocetak.plusMinutes(drugi.getTrajanjeMinuta());

            var od = pocetak.isAfter(drugiPocetak) ? pocetak : drugiPocetak;
            var doKada = kraj.isBefore(drugiKraj) ? kraj : drugiKraj;

            if (od.isBefore(doKada)) {
                promjene.merge(od, dodjela.getKolicina().longValue(), Long::sum);
                promjene.merge(doKada, -dodjela.getKolicina().longValue(), Long::sum);
            }
        }

        long zauzeto = kolicina;
        for (long promjena : promjene.values()) {
            zauzeto += promjena;
            if (zauzeto > resurs.getKolicina()) {
                throw new IllegalArgumentException(
                        "Nema dovoljno raspoloživih resursa za taj termin"
                );
            }
        }
    }

    @Override
    public TerminStatistikaResponse dohvatiStatistikuTermina(Long id) {
        var termin = terminRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Termin s tim id ne postoji"));
        return terminRepository.dohvatiStatistikuTermina(termin);
    }

    @Override
    public List<TerminStatistikaResponse> dohvatiStatistikuSvihTerminaSortiranoPoPopularnostiSilazno() {
        return terminRepository.dohvatiStatistikuSvihTerminaSortiranoPoPopularnostiSilazno();
    }
}
