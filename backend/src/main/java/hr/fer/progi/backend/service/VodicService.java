package hr.fer.progi.backend.service;

import hr.fer.progi.backend.dto.response.VodicStatistikaResponse;
import hr.fer.progi.backend.model.Korisnik;

import java.util.List;

public interface VodicService {
    Korisnik getVodic(Long id);

    VodicStatistikaResponse dohvatiStatistikuVodica(Long id);

    List<VodicStatistikaResponse> dohvatiStatistikuSvihVodicaSortiranoPoOcjeniSilazno();

    List<Korisnik> dohvatiVodice();
}
