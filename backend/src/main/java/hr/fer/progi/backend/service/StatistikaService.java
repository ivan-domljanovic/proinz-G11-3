package hr.fer.progi.backend.service;

import hr.fer.progi.backend.dto.response.DodatnaUslugaStatistikaResponse;
import hr.fer.progi.backend.dto.response.IzletStatistikaResponse;
import hr.fer.progi.backend.dto.response.TerminStatistikaResponse;
import hr.fer.progi.backend.dto.response.VodicStatistikaResponse;

import java.util.List;

public interface StatistikaService {
    DodatnaUslugaStatistikaResponse dohvatiStatistikuDodatneUsluge(Long id);

    List<DodatnaUslugaStatistikaResponse> dohvatiStatistikuSvihDodatnihUslugaSortiranoPoPopularnostiSilazno();

    IzletStatistikaResponse dohvatiStatistikuIzleta(Long id);

    List<IzletStatistikaResponse> dohvatiStatistikuSvihIzletaSortiranoPoPopularnostiSilazno();

    TerminStatistikaResponse dohvatiStatistikuTermina(Long id);

    List<TerminStatistikaResponse> dohvatiStatistikuSvihTerminaSortiranoPoPopularnostiSilazno();

    VodicStatistikaResponse dohvatiStatistikuVodica(Long id);

    List<VodicStatistikaResponse> dohvatiStatistikuSvihVodicaSortiranoPoOcjeniSilazno();
}
