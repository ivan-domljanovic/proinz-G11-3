package hr.fer.progi.backend.dto.response;

public record VodicResponse(
        Long id,
        String ime,
        String prezime,
        String avatarUrl
) {
}