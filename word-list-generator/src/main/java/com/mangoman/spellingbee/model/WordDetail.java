package com.mangoman.spellingbee.model;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;
import lombok.ToString;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class WordDetail implements Comparable<WordDetail> {
    String word;
    String partOfSpeech;
    String origin;
    String definition;
    boolean isSuccessfulFetch;

    @Override
    public int compareTo(WordDetail that) {
        if (that == null || that.word == null) {
            return 1;
        };
        if(this.word == null) {
            return -1;
        }
        return this.word.compareTo(that.word);
    }
}