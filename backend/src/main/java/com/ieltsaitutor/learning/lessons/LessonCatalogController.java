package com.ieltsaitutor.learning.lessons;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/**
 * Public read-only endpoints serving structured IELTS 4-skill lessons and official exam format overviews.
 */
@RestController
@RequestMapping("/api/lessons")
public class LessonCatalogController {
    private final IeltsLessonCatalog catalog;

    public LessonCatalogController(IeltsLessonCatalog catalog) {
        this.catalog = catalog;
    }

    @GetMapping
    public IeltsLessonCatalog.CurriculumResponse list(@RequestParam(required = false) String skill) {
        return catalog.getCurriculum(skill);
    }

    @GetMapping("/{skill}")
    public IeltsLessonCatalog.CurriculumResponse bySkill(@PathVariable String skill) {
        return catalog.getCurriculum(skill);
    }
}
