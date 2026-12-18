package hr.fer.progi.backend.service.impl;

import hr.fer.progi.backend.dto.response.VodicStatistikaResponse;
import hr.fer.progi.backend.enums.Uloga;
import hr.fer.progi.backend.model.Korisnik;
import hr.fer.progi.backend.repository.VodicRepository;
import hr.fer.progi.backend.service.KorisnikService;
import hr.fer.progi.backend.service.VodicService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
@RequiredArgsConstructor
public class VodicServiceImpl implements VodicService {
    private final VodicRepository vodicRepository;
    private final KorisnikService korisnikService;

    @Override
    public Korisnik getVodic(Long id) {
        Korisnik vodic = korisnikService.getKorisnik(id);
        if (!vodic.getUloge().contains(Uloga.VODIC)) {
            throw new IllegalArgumentException("Korisnik nije vodic");
        }
        return vodic;
    }

    @Override
    public VodicStatistikaResponse dohvatiStatistikuVodica(Long id) {
        Korisnik vodic = getVodic(id);
        return vodicRepository.dohvatiStatistikuVodica(vodic);
    }

    @Override
    public List<VodicStatistikaResponse> dohvatiStatistikuSvihVodicaSortiranoPoOcjeniSilazno() {
        return vodicRepository.dohvatiStatistikuSvihVodicaSortiranoPoOcjeniSilazno();
    }

    @Override
    public List<Korisnik> dohvatiVodice() {
        return vodicRepository.findAllByUlogeContaining(Uloga.VODIC);
    }
}
