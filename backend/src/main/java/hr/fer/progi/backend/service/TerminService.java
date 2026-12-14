package hr.fer.progi.backend.service;

import hr.fer.progi.backend.dto.request.*;
import hr.fer.progi.backend.dto.response.TerminStatistikaResponse;
import hr.fer.progi.backend.model.Termin;
import hr.fer.progi.backend.model.TerminResurs;

import java.util.List;

public interface TerminService {

    Integer dohvatiBrojSlobodnihMjesta(Termin termin);

    Termin getTermin(Long id);

    Termin dohvatiTerminZaUpravljanje(Long id, Long korisnikId);

    List<Termin> dohvatiSveTermine(Long korisnikId);

    Termin kreirajTermin(TerminCreateRequest request, Long korisnikId);

    Termin azurirajTermin(Long id, TerminUpdateRequest request, Long korisnikId);

    void obrisiTermin(Long id, Long korisnikId);

    Termin postaviVodice(Long id, TerminSetVodiciRequest request, Long korisnikId);


    List<TerminResurs> dohvatiSveResurseTermina(Long id, Long korisnikId);

    void makniResursTerminu(Long terminId, Long resursId, Long korisnikId);

    TerminResurs dodijeliResursTerminu(Long id, TerminResursSetRequest request, Long korisnikId);

    TerminResurs azurirajKolicinuResursaTerminu(Long terminId, Long resursId,
                                                TerminResursUpdateRequest request, Long korisnikId);

    TerminStatistikaResponse dohvatiStatistikuTermina(Long id);

    List<TerminStatistikaResponse> dohvatiStatistikuSvihTerminaSortiranoPoPopularnostiSilazno();
}
