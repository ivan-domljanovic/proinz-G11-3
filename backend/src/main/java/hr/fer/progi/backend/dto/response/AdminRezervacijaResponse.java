package hr.fer.progi.backend.dto.response;

import java.time.LocalDateTime;
import java.util.List;

public record AdminRezervacijaResponse(
        Long id,
        String status,
        Integer brojMjesta,
        LocalDateTime vrijemeRezervacije,
        Long korisnikId,
        String ime,
        String prezime,
        String email,
        Long izletId,
        String nazivIzleta,
        TerminResponse termin,
        List<DodatnaUslugaResponse> dodatneUsluge
) {
}
