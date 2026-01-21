package com.mangoman.spellingbee.model;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;
import lombok.NonNull;

import java.util.List;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class WordLevel implements Comparable<WordLevel> {
    @NonNull
    private String level;
    private List<WordDetail> words;

    @Override
    public int compareTo(WordLevel that) {
        if (that == null || that.level == null) {
            return 1;
        };
        if(this.level == null) {
            return -1;
        }
        return this.level.compareTo(that.level);
    }
}