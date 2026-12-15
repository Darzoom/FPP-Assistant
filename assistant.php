<div id="fpp-assistant"><h2>FPP Setup &amp; Troubleshooting Assistant</h2><p>Preview 0.2.1-dev — read-only. No settings are changed.</p><p>Choose what you need help with. The assistant does not change settings.</p><button class="btn btn-outline-primary mb-2" type="button" id="as-helper">Zoom Room Helper</button><h3>Hobbyist Assistant</h3><button class="btn btn-outline-primary mb-2" type="button" id="as-setup">Guide my setup</button> <button class="btn btn-outline-primary mb-2" type="button" id="as-trouble">Troubleshoot my show</button> <button class="btn btn-outline-primary mb-2" type="button" id="as-discover">Discover my equipment</button><div id="as-work" class="mt-3" ></div></div>
<script>
<?php
$knowledge = json_decode(@file_get_contents(__DIR__ . '/knowledge/workflows.json') ?: 'null', true);
echo 'window.AssistantKnowledge = ' . (json_encode($knowledge, JSON_HEX_TAG | JSON_HEX_AMP | JSON_HEX_APOS | JSON_HEX_QUOT) ?: 'null') . ';';
?>
<?php readfile(__DIR__ . '/discovery.js'); ?>
<?php readfile(__DIR__ . '/assistant.js'); ?>
</script>
