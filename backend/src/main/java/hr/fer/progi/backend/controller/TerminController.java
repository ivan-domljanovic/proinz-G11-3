package hr.fer.progi.backend.controller;

import hr.fer.progi.backend.dto.request.*;
import hr.fer.progi.backend.dto.response.TerminResponse;
import hr.fer.progi.backend.dto.response.TerminResursResponse;
import hr.fer.progi.backend.mapper.TerminMapper;
import hr.fer.progi.backend.mapper.TerminResursMapper;
import hr.fer.progi.backend.security.AppOidcUser;
import hr.fer.progi.backend.service.TerminService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequiredArgsConstructor
@RequestMapping("/api/termini")
public class TerminController {

    private final TerminService terminService;
    private final TerminMapper terminMapper;
    private final TerminResursMapper terminResursMapper;

    @GetMapping("")
    public ResponseEntity<List<TerminResponse>> dohvatiSveTermine(
            @AuthenticationPrincipal AppOidcUser user) {
        var data = terminService.dohvatiSveTermine(user.getUserId()).stream().map(
                terminMapper::toResponse).toList();
        return ResponseEntity.ok(data);
    }

    @GetMapping("/{id}")
    public ResponseEntity<TerminResponse> dohvatiTermin(
            @PathVariable Long id,
            @AuthenticationPrincipal AppOidcUser user) {
        var data = terminService.dohvatiTerminZaUpravljanje(id, user.getUserId());
        return ResponseEntity.ok(terminMapper.toResponse(data));
    }

    @PostMapping("")
    public ResponseEntity<TerminResponse> kreirajTermin(
            @Valid @RequestBody TerminCreateRequest request,
            @AuthenticationPrincipal AppOidcUser user) {
        var data = terminService.kreirajTermin(request, user.getUserId());
        return ResponseEntity.ok(terminMapper.toResponse(data));
    }

    @PostMapping("/{id}")
    public ResponseEntity<TerminResponse> azurirajTermin(
            @PathVariable Long id,
            @Valid @RequestBody TerminUpdateRequest request,
            @AuthenticationPrincipal AppOidcUser user) {
        var data = terminService.azurirajTermin(id, request, user.getUserId());
        return ResponseEntity.ok(terminMapper.toResponse(data));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> obrisiTermin(
            @PathVariable Long id,
            @AuthenticationPrincipal AppOidcUser user) {
        terminService.obrisiTermin(id, user.getUserId());
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/{terminId}/vodici")
    public ResponseEntity<TerminResponse> postaviVodice(
            @PathVariable Long terminId,
            @Valid @RequestBody TerminSetVodiciRequest request,
            @AuthenticationPrincipal AppOidcUser user) {
        var data = terminService.postaviVodice(terminId, request, user.getUserId());
        return ResponseEntity.ok(terminMapper.toResponse(data));
    }

    @GetMapping("/{id}/resursi")
    public ResponseEntity<List<TerminResursResponse>> sviResursiTermina(
            @PathVariable Long id,
            @AuthenticationPrincipal AppOidcUser user) {
        var data = terminService.dohvatiSveResurseTermina(id, user.getUserId()).stream().map(
                terminResursMapper::toResponse).toList();
        return ResponseEntity.ok(data);
    }

    @DeleteMapping("/{terminId}/resursi/{resursId}")
    public ResponseEntity<Void> makniResursTerminu(
            @PathVariable Long terminId,
            @PathVariable Long resursId,
            @AuthenticationPrincipal AppOidcUser user) {
        terminService.makniResursTerminu(terminId, resursId, user.getUserId());
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/{id}/resursi")
    public ResponseEntity<TerminResursResponse> dodijeliResursTerminu(
            @PathVariable Long id,
            @Valid @RequestBody TerminResursSetRequest request,
            @AuthenticationPrincipal AppOidcUser user) {
        var data = terminService.dodijeliResursTerminu(id, request, user.getUserId());
        return ResponseEntity.status(HttpStatus.CREATED).body(terminResursMapper.toResponse(data));
    }

    @PostMapping("/{terminId}/resursi/{resursId}")
    public ResponseEntity<TerminResursResponse> azurirajKolicinuResursaTerminu(
            @PathVariable Long terminId,
            @PathVariable Long resursId,
            @Valid @RequestBody TerminResursUpdateRequest request,
            @AuthenticationPrincipal AppOidcUser user) {
        var data =
                terminService.azurirajKolicinuResursaTerminu(terminId, resursId, request, user.getUserId());
        return ResponseEntity.ok(terminResursMapper.toResponse(data));
    }
}
