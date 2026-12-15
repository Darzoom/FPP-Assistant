<style>
#fpp-assistant{max-width:1200px;margin:auto;padding:20px 12px;line-height:1.55}
#fpp-assistant .as-header{padding:24px;border-radius:12px;background:#19334d;color:#fff;margin-bottom:20px}
#fpp-assistant .as-header h2{color:inherit;margin:8px 0}
#fpp-assistant .as-eyebrow{font-size:.78em;letter-spacing:.1em;text-transform:uppercase}
#fpp-assistant .as-shell{display:grid;grid-template-columns:240px minmax(0,1fr);gap:20px}
#fpp-assistant .as-nav,#fpp-assistant .as-main{border:1px solid #8793a366;border-radius:10px;padding:18px;min-width:0}
#fpp-assistant .as-nav button{display:block;width:100%;text-align:left;margin:8px 0;white-space:normal;padding:10px}
#fpp-assistant .as-nav small{display:block;margin-top:16px;opacity:.8}
#fpp-assistant .as-nav button[aria-pressed=true]{background:#245b89;color:white;border-color:#245b89}
#fpp-assistant .as-intro{padding:8px 4px}
#fpp-assistant .as-intro h3{margin-top:0}
#fpp-assistant .as-intro li{margin:12px 0}
#fpp-assistant #as-work:not(:empty){padding:4px}
#fpp-assistant #as-work button{margin:4px 6px 4px 0;white-space:normal}
#fpp-assistant #as-work details{border-top:1px solid #8793a34d;padding:12px 0}
#fpp-assistant #as-work summary{cursor:pointer;font-weight:600}
#fpp-assistant button:focus-visible{outline:3px solid #3786d0;outline-offset:3px}
#fpp-assistant .as-footer{font-size:.85em;opacity:.8;margin-top:16px}
@media(max-width:700px){#fpp-assistant .as-shell{grid-template-columns:1fr}}
</style>
<div id="fpp-assistant">
<header class="as-header"><div class="as-eyebrow">FPP Assistant / Interface preview</div><h2>Show Setup &amp; Support</h2><p>Understand your show. Find problems. Make informed corrections.</p><small>Read-only diagnostics &middot; No settings are changed</small></header>
<div class="as-shell">
<nav class="as-nav" aria-label="Assistant workflows"><strong>My show</strong>
<button class="btn btn-outline-primary" type="button" id="as-setup" aria-pressed="false">Guide my setup</button>
<button class="btn btn-outline-primary" type="button" id="as-trouble" aria-pressed="false">Troubleshoot my show</button>
<button class="btn btn-outline-primary" type="button" id="as-discover" aria-pressed="false">Discover my equipment</button>
<small>COMMUNITY SUPPORT</small>
<button class="btn btn-outline-primary" type="button" id="as-helper" aria-pressed="false">Zoom Room Helper</button>
</nav>
<main class="as-main"><div id="as-intro" class="as-intro"><h3>Welcome to your show assistant</h3><p>Choose a task from the navigation to get started.</p><ol><li><strong>Configure with confidence.</strong> Understand playback roles, networking and audio.</li><li><strong>Find the cause of a problem.</strong> Review evidence and isolate the affected part of your show.</li><li><strong>Know what to do next.</strong> Understand recommended checks and how to verify results.</li></ol><p>Supporting another hobbyist? Choose Zoom Room Helper for caller-guided checks.</p></div><div id="as-work"></div></main>
</div><div class="as-footer">Local troubleshooting knowledge &middot; Read-only &middot; Interface evaluation build</div></div>
<script>
<?php
$knowledge = json_decode(@file_get_contents(__DIR__ . '/knowledge/workflows.json') ?: 'null', true);
echo 'window.AssistantKnowledge = ' . (json_encode($knowledge, JSON_HEX_TAG | JSON_HEX_AMP | JSON_HEX_APOS | JSON_HEX_QUOT) ?: 'null') . ';';
?>
<?php readfile(__DIR__ . '/discovery.js'); ?>
<?php readfile(__DIR__ . '/assistant.js'); ?>
document.querySelectorAll('#fpp-assistant .as-nav button').forEach(function(b){b.addEventListener('click',function(){document.getElementById('as-intro').hidden=true;document.querySelectorAll('#fpp-assistant .as-nav button').forEach(function(n){n.setAttribute('aria-pressed',String(n===b));});});});
</script>
