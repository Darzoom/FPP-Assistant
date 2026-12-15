<style>
#fpp-assistant{max-width:1100px;margin:0 auto;padding:24px 12px;line-height:1.55}
#fpp-assistant .as-header{border-bottom:1px solid #8793a34d;padding-bottom:18px;margin-bottom:24px}
#fpp-assistant .as-eyebrow{font-size:.8em;letter-spacing:.08em;text-transform:uppercase;font-weight:600}
#fpp-assistant .as-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(210px,1fr));gap:14px}
#fpp-assistant .as-tile{border:1px solid #8793a366;border-radius:10px;padding:18px;display:flex;flex-direction:column;align-items:flex-start;gap:10px}
#fpp-assistant .as-tile p{margin:0;flex:1}
#fpp-assistant .as-tile button{margin-top:auto}
#fpp-assistant #as-work:not(:empty){border:1px solid #8793a366;border-radius:10px;padding:20px;margin-top:24px}
#fpp-assistant #as-work button{margin:4px 6px 4px 0;white-space:normal}
#fpp-assistant #as-work details{border-top:1px solid #8793a34d;padding:12px 0}
#fpp-assistant #as-work summary{cursor:pointer;font-weight:600}
#fpp-assistant #as-work h4{margin-top:24px}
#fpp-assistant button:focus-visible{outline:3px solid #3786d0;outline-offset:3px}
</style>
<div id="fpp-assistant">
<header class="as-header"><div class="as-eyebrow">FPP Assistant · Interface preview</div><h2>Setup &amp; Troubleshooting Assistant</h2><p>Understand your configuration, isolate problems and learn what to do next.</p><p><strong>Read-only diagnostics.</strong> No settings are changed.</p></header>
<h3>Hobbyist Assistant</h3>
<div class="as-grid">
<section class="as-tile"><h4>Set up my show</h4><p>Get guidance on playback roles, networking and audio.</p><button class="btn btn-outline-primary" type="button" id="as-setup">Guide my setup</button></section>
<section class="as-tile"><h4>Find a problem</h4><p>Choose a symptom and review evidence and recommended checks.</p><button class="btn btn-primary" type="button" id="as-trouble">Troubleshoot my show</button></section>
<section class="as-tile"><h4>Review equipment</h4><p>Inspect locally reported network and device information.</p><button class="btn btn-outline-primary" type="button" id="as-discover">Discover my equipment</button></section>
</div>
<h3 class="mt-3">Supporting someone else?</h3>
<section class="as-tile"><h4>Zoom Room support</h4><p>Guide a caller through consistent diagnostic checks without assuming a root cause.</p><button class="btn btn-outline-primary" type="button" id="as-helper">Zoom Room Helper</button></section>
<div id="as-work" class="mt-3"></div></div>
<script>
<?php
$knowledge = json_decode(@file_get_contents(__DIR__ . '/knowledge/workflows.json') ?: 'null', true);
echo 'window.AssistantKnowledge = ' . (json_encode($knowledge, JSON_HEX_TAG | JSON_HEX_AMP | JSON_HEX_APOS | JSON_HEX_QUOT) ?: 'null') . ';';
?>
<?php readfile(__DIR__ . '/discovery.js'); ?>
<?php readfile(__DIR__ . '/assistant.js'); ?>
</script>
