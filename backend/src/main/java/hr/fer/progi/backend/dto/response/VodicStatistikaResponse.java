package hr.fer.progi.backend.dto.response;

public record VodicStatistikaResponse(
        String ime,
        String prezime,
        Double prosjecnaOcjena,
        Integer brojOdrzanihTermina
) {
}