package hr.fer.progi.backend.dto.response;

public record TerminStatistikaResponse(
        String naziv,
        Integer brojRealiziranihRezervacija,
        Integer brojOtkazanihRezervacija,
        Double prosjecnaOcjenaIzleta,
        Double prosjecnaOcjenaVodica,
        Double popunjenost,
        Double prihod
) {
}