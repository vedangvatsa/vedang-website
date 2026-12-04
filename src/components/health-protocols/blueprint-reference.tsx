import type { ReactNode } from 'react';
import { ExternalLink } from 'lucide-react';
import Link from 'next/link';

const blueprintPanelClass =
  'min-w-0 space-y-3 overflow-x-hidden rounded-[3px] border border-[#e3e3e0] bg-white px-4 py-4 dark:border-zinc-800 dark:bg-zinc-900/10 sm:px-5 sm:py-5';

// ── Data ──────────────────────────────────────────────────────────────────────

const quickStartRules = [
  'Eliminate added sugars completely.',
  'Eat whole foods: vegetables, fruits, nuts, and legumes.',
  'Elevate heart rate into cardiovascular training zones routinely.',
  'Incorporate compound resistance training.',
  'Perform mobility work and dynamic stretching daily.',
  'Maintain consistent hydration throughout the day.',
  'Get direct sunlight exposure immediately upon waking.',
  'Practice upright, active posture.',
  'Maintain meaningful social connection with friends weekly.',
  'Minimize contact with plastics in food and beverage storage.',
  'Practice structured diaphragmatic breathing during acute stress.',
  'Eliminate alcohol consumption.',
  'Disable non-essential smartphone notifications.',
  'Avoid smoking and inhaled toxins.',
  'Adopt protocol changes incrementally.',
  'Focus strictly on high-leverage habits Bryan Johnson ties to his own biomarker tracking.',
];

const supplements = [
  { name: 'Essential Capsules', dose: '3 servings/day', purpose: 'Vitamin D3, B-complex, Zinc (15 mg), Selenium, Iodine', source: 'https://www.youtube.com/watch?v=foa9ZhtyrfM&t=182' },
  { name: 'Advanced Antioxidants', dose: '1 softgel', purpose: 'Vitamin K1 (1,500 mcg), K2-MK4 (5 mg), K2-MK7 (600 mcg), Lycopene, Lutein (20 mg), Zeaxanthin', source: 'https://www.youtube.com/watch?v=58rZylfxnjE&t=280' },
  { name: 'NAC (N-Acetyl Cysteine)', dose: '3 caps', purpose: 'Glutathione precursor, liver support, antioxidant defense', source: 'https://www.youtube.com/watch?v=rioVRj7uSRk&t=13' },
  { name: 'Ginger + Cumin', dose: 'With antioxidant stack', purpose: 'Anti-inflammatory and digestive support', source: 'https://www.youtube.com/watch?v=rioVRj7uSRk&t=13' },
  { name: 'Red Yeast Rice', dose: '1 cap', purpose: 'Lipid management and cardiovascular support', source: 'https://www.youtube.com/watch?v=rioVRj7uSRk&t=13' },
  { name: 'Garlic Extract', dose: '1 softgel', purpose: 'Cardiovascular and arterial elasticity support', source: 'https://www.youtube.com/watch?v=rioVRj7uSRk&t=13' },
  { name: 'Proferrin (Heme Iron)', dose: '10 mg', purpose: 'Targeted iron levels; paired with Vitamin C for absorption', source: 'https://www.youtube.com/watch?v=OJZ4pjzwDLU&t=96' },
  { name: 'Hyaluronic Acid', dose: '300 mg', purpose: 'Joint mobility and tissue hydration', source: 'https://www.youtube.com/watch?v=User8_dkz9s&t=136' },
  { name: 'Collagen Peptides', dose: '20 g', purpose: 'Oral peptides for joint connective tissue and dermal health', source: 'https://www.youtube.com/watch?v=F_3p81GmHEg&t=258' },
  { name: 'Creatine Monohydrate', dose: '7.5 g total', purpose: 'Cognitive function, cellular hydration, and ATP regeneration', source: 'https://www.youtube.com/watch?v=djiU_pFTEVE&t=1032' },
  { name: 'DHEA + Melatonin', dose: 'Evening', purpose: 'Targeted nighttime hormone and sleep architecture support', source: 'https://www.youtube.com/watch?v=User8_dkz9s&t=187' },
  { name: 'Calcium + Vitamin D', dose: 'Once daily', purpose: 'Bone density and skeletal system preservation', source: 'https://www.youtube.com/watch?v=Y2vpvcMzTVU&t=391' },
  { name: 'Liquid Iodine', dose: '125-250 mcg', purpose: 'Thyroid function support (alternating daily dosing)', source: 'https://www.youtube.com/watch?v=F_3p81GmHEg&t=238' },
];

const LONGEVITY_MIX_SOURCE = 'https://blueprint.bryanjohnson.com/products/blueprint-longevity-mix';

const meals = [
  { time: '5:25 AM', name: 'Pre-Workout Drink', items: 'Longevity Mix, Collagen Peptides, Creatine, Prebiotic Blend (GOS, Inulin, Arabinogalactan)', source: 'https://www.youtube.com/watch?v=XSaDL4EO0-g&t=79' },
  { time: '5:35 AM', name: 'Longevity Protein', items: 'Macadamias, walnuts, flaxseed, Pea protein, Extra Virgin Olive Oil (1 tbsp), Berries, Pomegranate juice', source: 'https://www.youtube.com/watch?v=LB9ovOjrw6U&t=594' },
  { time: '11:00 AM', name: 'Super Veggie', items: 'Black lentils (300 g), Broccoli (250 g), Cauliflower (150 g), Shiitake/Maitake mushrooms, Garlic, Ginger, Cumin, Hemp seeds, EVOO, Apple cider vinegar', source: 'https://www.youtube.com/watch?v=LB9ovOjrw6U&t=281' },
];

const sleepHabits = [
  { habit: 'Bedtime at 8:30 PM, waking naturally around 5:00 AM without alarms. Consistent schedule every day.', source: 'https://www.youtube.com/watch?v=XSaDL4EO0-g&t=36' },
  { habit: 'Dedicated 30-60 minute evening wind-down routine: reading, warm bath, and breathing exercises.', source: 'https://www.youtube.com/watch?v=LPzRwzivklA&t=2460' },
  { habit: 'Finish final meal at least 4 hours before bedtime to keep resting heart rate low during sleep.', source: 'https://www.youtube.com/watch?v=VGY_XMXMSZc&t=327' },
  { habit: 'Temperature-controlled sleep surface with progressive cooling for deep sleep cycles.', source: 'https://www.youtube.com/watch?v=3kAiPSEnrHI&t=471' },
  { habit: 'Reserve bedroom strictly for sleep and recovery. Complete blackout environment.', source: 'https://www.youtube.com/watch?v=LPzRwzivklA&t=2782' },
  { habit: 'Optimize resting heart rate and HRV prior to sleep through early meal timing and stress regulation.', source: 'https://www.youtube.com/watch?v=ev01uC8uUXI&t=610' },
  { habit: 'Auditory control with high-grade earplugs or consistent low-frequency sound mask.', source: 'https://www.youtube.com/watch?v=LPzRwzivklA&t=2656' },
  { habit: 'Eliminate digital screens and blue spectrum exposure 60 minutes prior to sleep.', source: 'https://www.youtube.com/watch?v=LPzRwzivklA&t=2196' },
  { habit: 'Daily wearable biometric sleep tracking (WHOOP and Oura) correlated against physiological recovery.', source: 'https://www.youtube.com/watch?v=8_iIB7_fYCg&t=1899' },
  { habit: 'Targeted evening supplementation: low-dose melatonin and DHEA.', source: 'https://www.youtube.com/watch?v=User8_dkz9s&t=187' },
];

const EXERCISE_SOURCE = 'https://www.youtube.com/watch?v=sYyVi-H-ozI&t=19';
const weeklySchedule = [
  { day: 'Monday', focus: 'Sled & Lower Body', detail: 'Sled push (95 lbs, 3-4 laps), split squats (3x10 each leg), tibialis raises (25 reps)' },
  { day: 'Tuesday', focus: 'Upper Body & Core', detail: 'Push-ups, pull-ups, tricep extensions, reverse push-ups, banded anti-rotation press' },
  { day: 'Wednesday', focus: 'Zone 2 Cardio', detail: 'Cycling or rowing in Zone 2; counts toward the 150 min/week steady-cardio target' },
  { day: 'Thursday', focus: 'Power & Compound Lifts', detail: 'Medicine ball slams, power skips, kettlebell swings, and deadlifts' },
  { day: 'Friday', focus: 'HIIT & Ground Mobility', detail: '4x4 minute high-intensity intervals paired with structured ground movement work' },
  { day: 'Saturday', focus: 'Dynamic Athletic Activity', detail: 'Tennis, surfing, or sport-specific movement for balance and proprioception' },
  { day: 'Sunday', focus: 'Active Recovery', detail: 'Targeted mobility, light walking, foam rolling, and joint decompression' },
];

const skincare = [
  { step: 'Red Light Therapy (AM)', detail: 'Targeted photobiomodulation every morning for facial skin health.' },
  { step: 'Mineral Sunscreen', detail: 'Broad-spectrum UVA/UVB mineral physical barrier applied before daylight exposure.' },
  { step: 'Physical UV Defense', detail: 'UV-blocking hats and clothing to avoid peak solar radiation damage.' },
  { step: 'Thermal Fractional Therapy', detail: 'Periodic clinical fractional skin treatments for dermal collagen turnover.' },
  { step: 'Topical Retinoid (PM)', detail: 'Prescription-grade tretinoin applied in the evening for cellular renewal.' },
  { step: 'Near-Infrared Full Body', detail: 'Full-body light therapy following heat exposure for systemic anti-inflammatory benefits.' },
];

const oralHealth = [
  { step: '1. Water Flosser', detail: 'High-pressure targeted water irrigation to clean gingival margins and interdental spaces.' },
  { step: '2. Dental Floss', detail: 'Mechanical flossing to remove plaque and biofilm between contact points.' },
  { step: '3. Sonic Brushing', detail: 'Soft-bristle electric toothbrush. Wait 30 minutes post-meal to safeguard enamel.' },
  { step: '4. Tongue Scraper', detail: 'Stainless steel scraping to clear tongue bacteria and improve oral microbiome health.' },
  { step: '5. Botanical Gum Care', detail: 'Topical tea tree oil application for antimicrobial gum tissue support.' },
];

function BlueprintSectionHeader({
  title,
  sourceHref,
  note,
  eyebrow,
  extraLinks,
}: {
  title: string;
  sourceHref?: string;
  note?: string;
  eyebrow?: string;
  extraLinks?: ReactNode;
}) {
  return (
    <header className="border-b border-border/30 pb-3 text-center">
      {eyebrow ? (
        <p className="mb-1 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">{eyebrow}</p>
      ) : null}
      <div className="flex flex-wrap items-center justify-center gap-2">
        <h2 className="text-lg font-bold tracking-tight text-foreground sm:text-xl">{title}</h2>
        {sourceHref ? <SourceLink href={sourceHref} /> : null}
      </div>
      {extraLinks ? (
        <div className="mt-2 flex flex-wrap items-center justify-center gap-x-3 gap-y-1">{extraLinks}</div>
      ) : null}
      {note ? <p className="mx-auto mt-2 max-w-xl text-xs text-muted-foreground">{note}</p> : null}
    </header>
  );
}

function BlueprintStatSummary({
  caption,
  stats,
}: {
  caption: string;
  stats: { label: string; value: string; detail?: string }[];
}) {
  return (
    <div className="space-y-2">
      <p className="text-center text-xs text-muted-foreground">{caption}</p>
      <dl className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map((stat) => (
          <div key={stat.label} className="rounded-[3px] bg-muted/20 px-3 py-2 text-center sm:text-left">
            <dt className="text-xs font-medium text-muted-foreground">{stat.label}</dt>
            <dd className="mt-0.5 text-sm font-semibold text-foreground">{stat.value}</dd>
            {stat.detail ? (
              <dd className="mt-0.5 text-xs leading-snug text-muted-foreground">{stat.detail}</dd>
            ) : null}
          </div>
        ))}
      </dl>
    </div>
  );
}

function SourceLink({ href, label }: { href: string; label?: string }) {
  const ariaLabel =
    label ??
    (href.includes('youtube.com') || href.includes('youtu.be')
      ? 'Open Bryan Johnson Blueprint source video'
      : 'Open Bryan Johnson Blueprint source page');

  return (
    <Link
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={ariaLabel}
      className="inline-flex items-center gap-1 rounded-sm p-1.5 -m-1 text-muted-foreground/60 hover:text-foreground transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
    >
      {label ? <span className="text-xs">{label}</span> : null}
      <ExternalLink className="h-3.5 w-3.5 shrink-0" aria-hidden />
    </Link>
  );
}

export function BlueprintProtocolReference() {
  return (
    <div className="space-y-4">
      <section id="quick-start" className={blueprintPanelClass}>
        <BlueprintSectionHeader
          eyebrow="Bryan Johnson Blueprint"
          title="Core Lifestyle Rules"
          note="Summarized lifestyle rules from Bryan Johnson's public Blueprint materials—not generic podcast quotes from the transcript index above."
          extraLinks={
            <>
              <SourceLink
                href="https://blueprint.bryanjohnson.com/pages/blueprint-protocol"
                label="Official protocol"
              />
              <SourceLink href="https://x.com/bryan_johnson/status/2054294779194982637" label="Distilled rules" />
            </>
          }
        />

        <p className="text-center text-xs leading-relaxed text-muted-foreground">
          Each line restates a rule Bryan Johnson publishes for his Blueprint routine.
        </p>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-2 py-1">
          {quickStartRules.map((rule, idx) => (
            <div key={idx} className="flex items-baseline gap-3 text-sm text-foreground/90">
              <span className="text-xs font-mono text-muted-foreground/50 w-5 shrink-0 text-right">{idx + 1}.</span>
              <span className="leading-snug">{rule}</span>
            </div>
          ))}
        </div>
      </section>

      {/* ── Nutrition ── */}
      <section id="nutrition" className={blueprintPanelClass}>
        <BlueprintSectionHeader
          eyebrow="Bryan Johnson Blueprint"
          title="Nutrition & Daily Meals"
          sourceHref="https://blueprint.bryanjohnson.com/pages/blueprint-protocol#nutrition"
          note="Meals and macros from Bryan Johnson's published Blueprint plan—not podcast lines from the transcript index above."
        />

        <BlueprintStatSummary
          caption="Bryan Johnson's daily intake on roughly 10% caloric restriction (published Blueprint macro split)."
          stats={[
            { label: 'Calories', value: '2,250 kcal/day', detail: 'Johnson: about 10% below his maintenance' },
            { label: 'Protein', value: '130 g/day', detail: '25% of his Blueprint calories' },
            { label: 'Carbohydrates', value: '206 g/day', detail: '35% of his Blueprint calories' },
            { label: 'Fat', value: '101 g/day', detail: '40% of his Blueprint calories' },
          ]}
        />

        <p className="text-center text-xs leading-relaxed text-muted-foreground">
          Three feedings in Bryan Johnson&apos;s public routine: morning pre-workout drink, morning protein meal, then
          Super Veggie before noon. Johnson stops eating at least 4 hours before bed (see Sleep).
        </p>

        <p className="text-center text-xs text-muted-foreground">
          Meal names and times from Johnson&apos;s public Blueprint day; link icons open the YouTube moment or product
          page we used as source.
        </p>

        <div className="divide-y divide-border/30">
            {meals.map((meal) => (
              <div key={meal.name} className="py-2 flex flex-col sm:flex-row sm:items-start gap-2 sm:gap-4 text-sm">
                <span className="text-xs font-mono text-muted-foreground/70 shrink-0 sm:w-20 pt-0.5">{meal.time}</span>
                <div className="flex-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-semibold text-foreground">{meal.name}</span>
                    <SourceLink href={meal.source} />
                    {meal.name === 'Pre-Workout Drink' ? (
                      <SourceLink href={LONGEVITY_MIX_SOURCE} label="Longevity Mix" />
                    ) : null}
                  </div>
                  <p className="text-sm text-muted-foreground mt-1 leading-relaxed">{meal.items}</p>
                </div>
              </div>
            ))}
        </div>
      </section>

      {/* ── Exercise ── */}
      <section id="exercise" className={blueprintPanelClass}>
        <BlueprintSectionHeader
          eyebrow="Bryan Johnson Blueprint"
          title="Exercise Programming"
          sourceHref={EXERCISE_SOURCE}
          note="Published training targets and weekly split from Bryan Johnson's Blueprint—not exercise advice mined from Huberman or Attia podcast transcripts."
          extraLinks={
            <SourceLink
              href="https://blueprint.bryanjohnson.com/pages/blueprint-protocol#exercise"
              label="Blueprint exercise"
            />
          }
        />

        <BlueprintStatSummary
          caption="Bryan Johnson's published weekly volume targets (about six hours of structured work across the categories below)."
          stats={[
            {
              label: 'Total structured exercise',
              value: '6 hours/week',
              detail: 'Johnson: all programmed sessions combined',
            },
            {
              label: 'Zone 2 cardio',
              value: '150 minutes/week',
              detail: 'His steady aerobic target (e.g. cycling, rowing)',
            },
            {
              label: 'High-intensity cardio',
              value: '75 minutes/week',
              detail: 'His hard intervals / HIIT target',
            },
            {
              label: 'Resistance training',
              value: '3 sessions/week',
              detail: 'His compound strength sessions',
            },
          ]}
        />

        <h3 className="text-center text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          Day-by-day split
        </h3>
        <p className="text-center text-xs text-muted-foreground">
          Bryan Johnson&apos;s sample week from Blueprint exercise content (not Attia/Huberman training advice).
        </p>

        <div className="divide-y divide-border/30">
            {weeklySchedule.map((day) => (
              <div key={day.day} className="py-2 flex flex-col sm:flex-row sm:items-start gap-1 sm:gap-6 text-sm">
                <span className="text-xs font-mono text-muted-foreground/70 shrink-0 sm:w-24 pt-0.5">{day.day}</span>
                <div className="flex-1">
                  <span className="font-semibold text-foreground">{day.focus}</span>
                  <p className="text-muted-foreground text-xs mt-0.5 leading-relaxed">{day.detail}</p>
                </div>
              </div>
            ))}
        </div>
      </section>

      {/* ── Sleep ── */}
      <section id="sleep" className={blueprintPanelClass}>
        <BlueprintSectionHeader
          eyebrow="Bryan Johnson Blueprint"
          title="Sleep Protocol"
          sourceHref="https://blueprint.bryanjohnson.com/pages/blueprint-protocol#sleep"
          note="From Bryan Johnson's Blueprint site and his Blueprint-focused public videos—not the podcast transcript index at the top of this page."
        />

        <p className="text-center text-xs text-muted-foreground">
          Habits Johnson describes for his own sleep setup; video links are Blueprint-related clips, not the podcast
          index.
        </p>

        <div className="divide-y divide-border/30">
          {sleepHabits.map((item, idx) => (
            <div key={idx} className="flex flex-col gap-2 py-2 text-sm sm:flex-row sm:items-start sm:justify-between sm:gap-4">
              <div className="flex min-w-0 flex-1 items-start gap-3">
                <span className="text-xs font-mono text-muted-foreground/50 w-5 shrink-0 text-right mt-0.5">{idx + 1}.</span>
                <p className="text-foreground/90 leading-relaxed break-words">{item.habit}</p>
              </div>
              <div className="shrink-0 self-end sm:self-start">
                <SourceLink href={item.source} />
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* ── Supplements ── */}
      <section id="supplements" className={blueprintPanelClass}>
        <BlueprintSectionHeader
          eyebrow="Bryan Johnson Blueprint"
          title="Supplement Regimen"
          sourceHref="https://blueprint.bryanjohnson.com/pages/blueprint-protocol#daily-routine"
          note="From Bryan Johnson's Blueprint videos and site; doses reflect what he reports taking, not medical guidance."
        />

        <p className="text-center text-xs text-muted-foreground">
          Johnson&apos;s reported stack and doses; each row links to a Blueprint video where he discusses that product.
        </p>

        <div className="divide-y divide-border/30">
          {supplements.map((supp) => (
            <div key={supp.name} className="py-2 flex flex-col sm:flex-row sm:items-baseline justify-between gap-1.5 sm:gap-4 text-sm">
              <div className="flex-1">
                <span className="font-semibold text-foreground">{supp.name}</span>
                <span className="text-muted-foreground text-xs sm:ml-2 block sm:inline mt-0.5 sm:mt-0">{supp.purpose}</span>
              </div>
              <div className="flex items-center gap-3 shrink-0">
                <span className="text-xs text-muted-foreground">
                  <span className="font-medium text-foreground/80">Dose:</span>{' '}
                  <span className="font-mono">{supp.dose}</span>
                </span>
                <SourceLink href={supp.source} />
              </div>
            </div>
          ))}
        </div>
      </section>

      <section id="skincare" className={blueprintPanelClass}>
        <BlueprintSectionHeader
          eyebrow="Bryan Johnson Blueprint"
          title="Skincare & oral care"
          note="Morning and evening skin and oral steps from Bryan Johnson's Blueprint demos and site (same source scope as sections above)."
          extraLinks={
            <>
              <SourceLink
                href="https://blueprint.bryanjohnson.com/pages/blueprint-protocol#skin"
                label="Skin"
              />
              <SourceLink
                href="https://blueprint.bryanjohnson.com/pages/blueprint-protocol#oral"
                label="Oral"
              />
            </>
          }
        />
        <p className="text-center text-xs text-muted-foreground">
          Documented skin and oral steps from Johnson&apos;s public Blueprint demos (no per-step video links in this
          table).
        </p>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 md:gap-6">
          <div>
            <h3 className="mb-2 text-center text-xs font-semibold uppercase tracking-wider text-muted-foreground md:text-left">
              Skin (Johnson&apos;s routine)
            </h3>
            <div className="divide-y divide-border/30">
            {skincare.map((item, idx) => (
              <div key={idx} className="py-1.5 text-sm">
                <span className="font-semibold text-foreground text-xs">{item.step}</span>
                <span className="text-muted-foreground text-xs"> · {item.detail}</span>
              </div>
            ))}
            </div>
          </div>
          <div id="oral-health">
            <h3 className="mb-2 text-center text-xs font-semibold uppercase tracking-wider text-muted-foreground md:text-left">
              Oral (Johnson&apos;s routine)
            </h3>
            <div className="divide-y divide-border/30">
            {oralHealth.map((item, idx) => (
              <div key={idx} className="py-1.5 text-sm">
                <span className="font-semibold text-foreground text-xs">{item.step}</span>
                <span className="text-muted-foreground text-xs"> · {item.detail}</span>
              </div>
            ))}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
