package hr.fer.progi.backend.model;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.util.List;

@Entity
@Table(name = "izleti")
@Getter
@Setter
@AllArgsConstructor
@NoArgsConstructor
public class Izlet {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "organizator_id", nullable = false)
    private Korisnik organizator;

    private String naziv;
    private String opis;
    private String kategorijaAktivnosti;

    private String lokacija;

    @Column(nullable = false)
    private boolean obrisan = false;

    @ManyToMany(fetch = FetchType.EAGER)
    private List<Atrakcija> atrakcije;

    @ManyToMany(fetch = FetchType.EAGER)
    private List<DodatnaUsluga> dodatneUsluge;

    @OneToMany(mappedBy = "izlet", cascade = CascadeType.ALL, orphanRemoval = true)
    private List<Termin> termini;

    public Izlet(String naziv, String opis, String kategorijaAktivnosti, String lokacija,
                 List<Atrakcija> atrakcije, List<DodatnaUsluga> dodatneUsluge) {
        this.naziv = naziv;
        this.opis = opis;
        this.kategorijaAktivnosti = kategorijaAktivnosti;
        this.lokacija = lokacija;
        this.atrakcije = atrakcije;
        this.dodatneUsluge = dodatneUsluge;
    }
}
