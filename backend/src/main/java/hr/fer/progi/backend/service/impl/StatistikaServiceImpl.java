package hr.fer.progi.backend.service.impl;

import hr.fer.progi.backend.dto.response.DodatnaUslugaStatistikaResponse;
import hr.fer.progi.backend.dto.response.IzletStatistikaResponse;
import hr.fer.progi.backend.dto.response.TerminStatistikaResponse;
import hr.fer.progi.backend.dto.response.VodicStatistikaResponse;
import hr.fer.progi.backend.service.*;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
@RequiredArgsConstructor
public class StatistikaServiceImpl implements StatistikaService {
    private final DodatnaUslugaService dodatnaUslugaService;
    private final IzletService izletService;
    private final TerminService terminService;
    private final VodicService vodicService;


    @Override
    public DodatnaUslugaStatistikaResponse dohvatiStatistikuDodatneUsluge(Long id) {
        return dodatnaUslugaService.dohvatiStatistikuDodatneUsluge(id);
    }

    @Override
    public List<DodatnaUslugaStatistikaResponse> dohvatiStatistikuSvihDodatnihUslugaSortiranoPoPopularnostiSilazno() {
        return dodatnaUslugaService.dohvatiStatistikuSvihDodatnihUslugaSortiranoPoPopularnostiSilazno();
    }

    @Override
    public IzletStatistikaResponse dohvatiStatistikuIzleta(Long id) {
        return izletService.dohvatiStatistikuIzleta(id);
    }

    @Override
    public List<IzletStatistikaResponse> dohvatiStatistikuSvihIzletaSortiranoPoPopularnostiSilazno() {
        return izletService.dohvatiStatistikuSvihIzletaSortiranoPoPopularnostiSilazno();
    }

    @Override
    public TerminStatistikaResponse dohvatiStatistikuTermina(Long id) {
        return terminService.dohvatiStatistikuTermina(id);
    }

    @Override
    public List<TerminStatistikaResponse> dohvatiStatistikuSvihTerminaSortiranoPoPopularnostiSilazno() {
        return terminService.dohvatiStatistikuSvihTerminaSortiranoPoPopularnostiSilazno();
    }

    @Override
    public VodicStatistikaResponse dohvatiStatistikuVodica(Long id) {
        return vodicService.dohvatiStatistikuVodica(id);
    }

    @Override
    public List<VodicStatistikaResponse> dohvatiStatistikuSvihVodicaSortiranoPoOcjeniSilazno() {
        return vodicService.dohvatiStatistikuSvihVodicaSortiranoPoOcjeniSilazno();
    }
}
