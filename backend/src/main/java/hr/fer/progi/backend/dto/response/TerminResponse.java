package hr.fer.progi.backend.dto.response;

import java.time.LocalDateTime;
import java.util.Set;

public record TerminResponse(
        Long id,
        LocalDateTime datumVrijeme,
        String mjestoPolaska,
        Double cijena,
        Integer trajanjeMinuta,
        Integer brojSlobodnihMjesta,
        Integer kapacitet,
        Integer potrebanBrojVodica,
        Set<VodicResponse> vodici
) {
    public TerminResponse {
        vodici = vodici == null ? Set.of() : vodici;
    }
}

