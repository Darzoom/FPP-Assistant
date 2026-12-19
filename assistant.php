<style>
#fpp-assistant{max-width:1120px;margin:20px auto;padding:24px;background:#101c2d;color:#e2e8f0;border-radius:16px;font:15px/1.6 system-ui,sans-serif;box-sizing:border-box}
#fpp-assistant *{box-sizing:border-box}
#fpp-assistant h2,#fpp-assistant h3,#fpp-assistant h4,#fpp-assistant h5{color:#f8fafc;line-height:1.3;margin:16px 0 10px}
#fpp-assistant .as-brand{display:flex;align-items:center;gap:14px;padding-bottom:18px;border-bottom:1px solid #334155}
#fpp-assistant .as-logo{background:#2563eb;border-radius:10px;padding:10px;display:flex}
#fpp-assistant .as-brand strong{font-size:23px;display:block;line-height:1.2}
#fpp-assistant small,#fpp-assistant .as-muted{color:#a9bdd3}
#fpp-assistant .as-version{margin-left:auto}
#fpp-assistant .as-nav{display:flex;gap:8px;flex-wrap:wrap;margin:20px 0}
#fpp-assistant button{font:inherit;cursor:pointer;border:1px solid #456078;border-radius:8px;padding:10px 16px;background:#20364e;color:#f8fafc;white-space:normal}
#fpp-assistant button:hover{background:#34577a}
#fpp-assistant button[aria-pressed=true],#fpp-assistant .as-primary{background:#2563eb;border-color:#2563eb;color:white}
#fpp-assistant button:focus-visible,#fpp-assistant summary:focus-visible{outline:3px solid #93c5fd;outline-offset:3px}
#fpp-assistant .as-status{display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:12px;margin:18px 0}
#fpp-assistant .as-status article,#fpp-assistant .as-panel,#fpp-assistant .as-finding{background:#1e3047;border:1px solid #34465c;border-radius:10px;padding:18px}
#fpp-assistant .as-status strong{display:block;font-size:24px;line-height:1.3;margin:8px 0;overflow-wrap:anywhere}
#fpp-assistant .as-status small{display:block}
#fpp-assistant .as-panel{margin:16px 0}
#fpp-assistant .as-actions{display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:12px}
#fpp-assistant .as-actions button{text-align:left;padding:18px}
#fpp-assistant .as-actions small{display:block;margin-top:4px}
#fpp-assistant .as-actions .as-primary small{color:#fff}
#fpp-assistant #as-work button{margin:4px 6px 4px 0}
#fpp-assistant #as-work details{background:#182a40;border:1px solid #34465c;border-radius:8px;padding:14px;margin:14px 0}
#fpp-assistant summary{cursor:pointer;font-weight:600}
#fpp-assistant .as-finding{border-left:4px solid #fbbf24;margin:12px 0}
#fpp-assistant .as-step{color:#93c5fd;font-weight:600}
#fpp-assistant input,#fpp-assistant select{max-width:100%;color:#f8fafc;background:#20364e;border:1px solid #64748b;border-radius:5px;padding:6px}
#fpp-assistant .as-comparison-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,310px),1fr));gap:12px;margin:14px 0}
#fpp-assistant .as-comparison-card{padding:16px;border:1px solid #34465c;border-radius:10px;background:#1e3047;overflow-wrap:anywhere}
#fpp-assistant .as-comparison-card h5{margin-top:7px}
#fpp-assistant .as-comparison-card p{margin:6px 0}
#fpp-assistant .as-comparison-card .as-comparison-next{margin-top:10px}
#fpp-assistant #as-work .as-comparison-evidence{margin:10px 0 0;padding:8px 10px}
#fpp-assistant .as-comparison-evidence summary{font-size:14px;color:#b9d5f1}
#fpp-assistant #as-device-findings{margin:20px 0}
#fpp-assistant .as-comparison-card[data-state=Review]{border-left:3px solid #fbbf24}
#fpp-assistant .as-comparison-card[data-state=Unknown]{border-left:3px solid #94a3b8}
#fpp-assistant .as-comparison-state{font-size:13px;color:#93c5fd}
#fpp-assistant .as-comparison-card[data-state=Review] .as-comparison-state{color:#fbbf24}
#fpp-assistant .as-comparison-card[data-state=Unknown] .as-comparison-state{color:#cbd5e1}
#fpp-assistant .as-comparison-card[data-state=Consistent] .as-comparison-state{color:#86efac}
#fpp-assistant .as-panel label{display:block;margin:10px 0}
#fpp-assistant .as-panel label input[type=checkbox]{margin-right:6px}
#fpp-assistant button:disabled{opacity:.5;cursor:not-allowed}
#fpp-assistant .as-stage-choice small{display:block;margin-top:6px;color:#a9bdd3;font-weight:normal}
#fpp-assistant #as-triage{grid-template-columns:repeat(auto-fit,minmax(min(100%,260px),1fr))}
#fpp-assistant #as-work details label{display:block;margin:10px 0}
#fpp-assistant .as-current-check h5{margin:12px 0 4px;font-size:15px;color:#93c5fd}
#fpp-assistant .as-current-check p{margin:0 0 8px}
#fpp-assistant .as-quick-verification{border-top:1px solid #456078;margin-top:16px;padding-top:8px}
#fpp-assistant .as-case-closure{margin-top:16px;padding:16px;border:1px solid #34465c;border-radius:10px;background:#182a40}
#fpp-assistant .as-case-closure h4{margin-top:0}
#fpp-assistant .as-case-details select{display:block;width:100%;margin-top:4px}
#fpp-assistant .as-case-status{padding:10px;border-left:3px solid #93c5fd;background:#182a40;overflow-wrap:anywhere}
#fpp-assistant .as-case-status[data-state=Review],#fpp-assistant .as-reset-notice{border-left:3px solid #fbbf24;background:#352e23;color:#fde68a;padding:10px}
#fpp-assistant .as-report-ready{border-top:1px solid #456078;padding-top:12px}
#fpp-assistant .as-footer{border-top:1px solid #334155;margin-top:24px;padding-top:12px;font-size:13px;color:#a9bdd3}
#fpp-assistant [hidden]{display:none!important}
@media(max-width:600px){#fpp-assistant{padding:16px;margin:8px auto}#fpp-assistant .as-status{grid-template-columns:repeat(2,minmax(0,1fr))}#fpp-assistant .as-status article{padding:12px}#fpp-assistant .as-status strong{font-size:19px}}
#fpp-assistant .as-choices{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:12px;margin:18px 0}
#fpp-assistant .as-choices button{text-align:left;min-height:60px;margin:0!important}
#fpp-assistant progress{width:100%;height:10px;accent-color:#60a5fa}
#fpp-assistant .as-results{margin-top:20px}
#fpp-assistant .as-unknown{border-left:3px solid #94a3b8;background:#1e3047;padding:12px;border-radius:4px}
#fpp-assistant .as-finding p:first-child{font-weight:600}
</style>
<div id="fpp-assistant">
<header class="as-brand"><span class="as-logo" aria-hidden="true"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2"><path d="M2 12h5l3-8 4 16 3-8h5"/></svg></span><div><strong>FPP Assistant</strong><small>Show configuration &amp; diagnostics</small></div><small class="as-version">Development preview</small></header>
<nav class="as-nav" aria-label="Assistant workflows"><button id="as-overview" type="button" aria-pressed="true">Overview</button><button id="as-setup" type="button" aria-pressed="false">Setup</button><button id="as-trouble" type="button" aria-pressed="false">Diagnostics</button><button id="as-helper" type="button" aria-pressed="false">Helper</button></nav>
<section id="as-home"><h2>What would you like to do?</h2>
<div class="as-actions"><button type="button" id="as-home-setup">Set up my FPP<small>Step-by-step guided setup</small></button><button type="button" id="as-home-trouble" class="as-primary">Fix a show problem<small>Find the next thing to check</small></button><button id="as-primary" type="button">Check my configuration<small>Read-only review of this FPP</small></button></div>
<h3>Show overview</h3><p class="as-muted">Your current configuration findings appear here after a check.</p>
<div class="as-status" aria-live="polite"><article><small>FPP Player</small><strong id="as-status-player">Not checked</strong><small>Reported daemon status</small></article><article><small>Network</small><strong id="as-status-network">Not checked</strong><small>Reported interfaces</small></article><article><small>Reported devices</small><strong id="as-status-devices">Not checked</strong><small>Inventory, not reachability</small></article><article><small>Configuration</small><strong id="as-status-config">Not checked</strong><small>Review findings</small></article></div>
<section class="as-panel"><h3>Configuration findings</h3><div id="as-summary" aria-live="polite"><p>No diagnostic checks have been run.</p></div></section>
<div class="as-actions"><button type="button" id="as-discover">Discover my equipment<small>Network and reported devices</small></button><button type="button" id="as-home-helper">Zoom Room Helper<small>Assist another hobbyist</small></button></div></section>
<section id="as-work" aria-label="Workflow workspace"></section>
<footer class="as-footer">Read-only diagnostics &middot; Local troubleshooting knowledge &middot; No settings changed</footer></div>
<script>
<?php
$knowledge = json_decode(@file_get_contents(__DIR__ . '/knowledge/workflows.json') ?: 'null', true);
echo 'window.AssistantKnowledge = ' . (json_encode($knowledge, JSON_HEX_TAG | JSON_HEX_AMP | JSON_HEX_APOS | JSON_HEX_QUOT) ?: 'null') . ';';
?>
<?php readfile(__DIR__ . '/discovery.js'); ?>
<?php readfile(__DIR__ . '/assistant.js'); ?>
</script>
