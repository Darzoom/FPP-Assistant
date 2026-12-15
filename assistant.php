<style>
#fpp-assistant{max-width:1200px;margin:auto;padding:24px 12px;font-family:system-ui,sans-serif;line-height:1.5}
#fpp-assistant .as-dashboard{background:#122338;color:#e2e8f0;border-radius:14px;padding:28px}
#fpp-assistant .as-dashboard h2,#fpp-assistant .as-dashboard h3{color:#fff;margin:0 0 8px}
#fpp-assistant .as-brand{display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid #34465c;padding-bottom:16px;margin-bottom:24px}
#fpp-assistant .as-brand strong{font-size:1.4rem}
#fpp-assistant .as-status{display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:12px;margin:20px 0}
#fpp-assistant .as-status div{background:#20364e;border-radius:8px;padding:16px}
#fpp-assistant .as-status small{display:block;color:#b8c9dc}
#fpp-assistant .as-status strong{display:block;margin-top:6px;color:white}
#fpp-assistant .as-nav{display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:10px;margin-top:16px}
#fpp-assistant .as-nav button{background:#20364e;color:white;border:1px solid #456078;border-radius:8px;padding:16px;text-align:left;white-space:normal}
#fpp-assistant .as-nav button:hover,#fpp-assistant .as-nav button[aria-pressed=true]{background:#34577a}
#fpp-assistant .as-nav small{display:block;color:#c3d5e7;margin-top:5px}
#fpp-assistant .as-primary{display:block;width:100%;background:#2563eb;color:white;border:0;border-radius:8px;text-align:left;padding:16px;font-weight:600}
#fpp-assistant .as-footer{border-top:1px solid #34465c;margin-top:20px;padding-top:12px;color:#b8c9dc;font-size:.85em}
#fpp-assistant #as-work:not(:empty){border:1px solid #8793a366;border-radius:12px;padding:24px;margin-top:20px}
#fpp-assistant #as-work button{margin:4px 6px 4px 0;white-space:normal}
#fpp-assistant #as-work details{border-top:1px solid #8793a34d;padding:12px 0}
#fpp-assistant button:focus-visible{outline:3px solid #60a5fa;outline-offset:3px}
</style>
<div id="fpp-assistant"><section class="as-dashboard">
<div class="as-brand"><strong>FPP Assistant</strong><small>v0.3 design preview</small></div>
<h2>Let's get your show running.</h2><p>Configure, diagnose and troubleshoot with confidence.</p>
<div class="as-status"><div><small>FPP connection</small><strong>Not checked</strong></div><div><small>Network</small><strong>Not checked</strong></div><div><small>Controllers</small><strong>Not checked</strong></div><div><small>Configuration</small><strong>Not checked</strong></div></div>
<button type="button" class="as-primary" id="as-primary">Start troubleshooting &nbsp; &#8594;</button>
<div class="as-nav" aria-label="Assistant workflows">
<button type="button" id="as-setup" aria-pressed="false">Guide my setup<small>Playback, networking and audio</small></button>
<button type="button" id="as-trouble" aria-pressed="false">Troubleshoot my show<small>Symptom-based diagnostic checks</small></button>
<button type="button" id="as-discover" aria-pressed="false">Discover my equipment<small>Locally reported devices and network</small></button>
<button type="button" id="as-helper" aria-pressed="false">Zoom Room Helper<small>Structured caller support</small></button></div>
<div class="as-footer">Read-only diagnostics &middot; Local troubleshooting knowledge &middot; Status tiles are unchecked in this preview</div>
</section><div id="as-work"></div></div>
<script>
<?php
$knowledge = json_decode(@file_get_contents(__DIR__ . '/knowledge/workflows.json') ?: 'null', true);
echo 'window.AssistantKnowledge = ' . (json_encode($knowledge, JSON_HEX_TAG | JSON_HEX_AMP | JSON_HEX_APOS | JSON_HEX_QUOT) ?: 'null') . ';';
?>
<?php readfile(__DIR__ . '/discovery.js'); ?>
<?php readfile(__DIR__ . '/assistant.js'); ?>
document.querySelectorAll('#fpp-assistant .as-nav button').forEach(function(b){b.addEventListener('click',function(){document.querySelectorAll('#fpp-assistant .as-nav button').forEach(function(n){n.setAttribute('aria-pressed',String(n===b));});});});
document.getElementById('as-primary').addEventListener('click',function(){document.getElementById('as-trouble').click();});
</script>
