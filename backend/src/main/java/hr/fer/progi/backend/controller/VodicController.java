package hr.fer.progi.backend.controller;

import hr.fer.progi.backend.dto.response.RecenzijaVodicaResponse;
import hr.fer.progi.backend.dto.response.VodicResponse;
import hr.fer.progi.backend.mapper.RecenzijaVodicaMapper;
import hr.fer.progi.backend.mapper.VodicMapper;
import hr.fer.progi.backend.service.RecenzijaVodicaService;
import hr.fer.progi.backend.service.VodicService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequiredArgsConstructor
@RequestMapping("/api/vodici")
public class VodicController {

    private final RecenzijaVodicaService recenzijaVodicaService;
    private final RecenzijaVodicaMapper recenzijaVodicaMapper;
    private final VodicService vodicService;
    private final VodicMapper vodicMapper;

    @GetMapping("/{id}/recenzije")
    public ResponseEntity<List<RecenzijaVodicaResponse>> dohvatiRecenzije(@PathVariable Long id) {
        var data = recenzijaVodicaService.dohvatiSveRecenzijeVodica(id).stream().map(
                recenzijaVodicaMapper::toResponse).toList();
        return ResponseEntity.ok(data);
    }

    @GetMapping("")
    public ResponseEntity<List<VodicResponse>> dohvatiVodice() {
         var data = vodicService.dohvatiVodice();
         return ResponseEntity.ok(data.stream().map(vodicMapper::toResponse).toList());
    }
}
