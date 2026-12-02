package com.example.demo.dto;

import java.util.List;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;

// Body of POST /coaches/me/drills (create) and PUT /coaches/me/drills/{id}
// (edit). PUT replaces every field, so leaving one out clears it. Only name
// is required; a null difficulty or duration passes @Pattern and @Positive.
public record DrillRequest(
    @NotBlank @Size(max = 100) String name,
    @Size(max = 2000) String description,
    @Size(max = 2000) String instructions,
    @Positive Integer durationMinutes,
    // Must match the CHECK constraint on drills.difficulty (V9).
    @Pattern(regexp = "beginner|intermediate|advanced") String difficulty,
    @Size(max = 200) String equipment,
    // http(s) only: the link is shown to players, so "javascript:" links
    // and the like are rejected.
    @Size(max = 500) @Pattern(regexp = "https?://.+") String demoVideoUrl,
    boolean requiresVideo,
    // The skills the drill trains; may be empty, but not missing.
    @NotNull List<@NotNull Integer> subAttributeIds
) {
}
