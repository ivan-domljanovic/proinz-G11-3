package hr.fer.progi.backend.dto.response;

public record IzletStatistikaResponse(
        String naziv,
        String kategorija,
        String lokacija,
        Double prosjecnaOcjena,
        Integer brojRealiziranihRezervacija,
        Integer brojOtkazanihRezervacija,
        Double popunjenost,
        Double prihod
) {
}
