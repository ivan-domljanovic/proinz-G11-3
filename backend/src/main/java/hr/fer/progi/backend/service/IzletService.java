package hr.fer.progi.backend.service;

import hr.fer.progi.backend.dto.request.IzletCreateRequest;
import hr.fer.progi.backend.dto.request.IzletSearchRequest;
import hr.fer.progi.backend.dto.request.IzletUpdateRequest;
import hr.fer.progi.backend.dto.response.IzletStatistikaResponse;
import hr.fer.progi.backend.model.Izlet;
import hr.fer.progi.backend.model.Termin;

import java.util.List;
import java.util.Map;

public interface IzletService {

    Izlet getIzletForUpdate(Long id, Long korisnikId);

    Izlet getIzlet(Long id);

    void provjeriOrganizatora(Izlet izlet, Long korisnikId);

    List<Izlet> dohvatiMojeIzlete(Long korisnikId);

    Izlet kreirajIzlet(IzletCreateRequest request, Long korisnikId);

    void obrisiIzlet(Long id, Long korisnikId);

    Izlet azurirajIzlet(Long id, IzletUpdateRequest request, Long korisnikId);

    List<Termin> dohvatiTermineIzleta(Long id);

    Map<Long, List<Termin>> pretraziIzlete(IzletSearchRequest request);

    IzletStatistikaResponse dohvatiStatistikuIzleta(Long id);

    List<IzletStatistikaResponse> dohvatiStatistikuSvihIzletaSortiranoPoPopularnostiSilazno();
}
