<?php
// Test form for the German server. It sends one e-mail to the test mailbox and stores nothing.
// It is only online while the workflow runs with "formular"; the next normal upload removes it.
declare(strict_types=1);
$mailbox = '__MAILBOX__';
// The server's own address: a mail in the name of another domain would look forged. The reply goes to the visitor
$sender = 'formular@' . '__FTP_HOST__';
$errors = [];
$sent = false;
$field = fn(string $name): string => trim(is_string($_POST[$name] ?? null) ? $_POST[$name] : '');
$name = $field('name');
$email = $field('email');
$message = $field('nachricht');
if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    if ($name === '' || mb_strlen($name) > 80 || preg_match('/[\r\n]/', $name)) $errors[] = 'Bitte geben Sie Ihren Namen ein.';
    if (!filter_var($email, FILTER_VALIDATE_EMAIL)) $errors[] = 'Bitte geben Sie eine gültige E-Mail-Adresse ein.';
    if ($message === '' || mb_strlen($message) > 2000) $errors[] = 'Bitte schreiben Sie eine Nachricht mit höchstens 2000 Zeichen.';
    // The field nobody sees: only robots fill it in
    if (!$errors && $field('website') === '') {
        $headers = [
            'From' => "Musterpraxis Demo <$sender>",
            'Reply-To' => $email,
            'MIME-Version' => '1.0',
            'Content-Type' => 'text/plain; charset=utf-8',
            'Content-Transfer-Encoding' => 'base64',
        ];
        $text = "Name: $name\nE-Mail: $email\n\n$message\n";
        $sent = mail($mailbox, mb_encode_mimeheader('Testnachricht über das Formular', 'UTF-8'), chunk_split(base64_encode($text)), $headers);
        if (!$sent) $errors[] = 'Die Nachricht konnte nicht gesendet werden. Bitte rufen Sie uns an.';
    }
}
header('Cache-Control: no-store');
if ($errors) http_response_code(422);
$safe = fn(string $s): string => htmlspecialchars($s, ENT_QUOTES, 'UTF-8');
?>
<!doctype html>
<html lang="de">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow">
<title>Formular-Test: Musterpraxis (Demo)</title>
<style>body{font:18px/1.5 system-ui,sans-serif;max-width:560px;margin:40px auto;padding:0 20px;color:#1c2b33}label{display:block;margin:20px 0 4px}input,textarea{font:inherit;width:100%;box-sizing:border-box;padding:10px;border:1px solid #5b6b73;border-radius:4px}button{font:inherit;margin-top:24px;padding:12px 24px;border:0;border-radius:4px;background:#23495a;color:#fff}.no{display:none}</style>
<h1>Formular-Test</h1>
<?php if ($sent): ?>
<p role="status">Vielen Dank, Ihre Nachricht wurde gesendet.</p>
<?php else: ?>
<?php foreach ($errors as $error): ?><p role="alert"><?= $safe($error) ?></p><?php endforeach ?>
<form method="post">
  <label for="name">Name</label><input id="name" name="name" maxlength="80" required value="<?= $safe($name) ?>">
  <label for="email">E-Mail</label><input id="email" name="email" type="email" required value="<?= $safe($email) ?>">
  <label for="nachricht">Nachricht</label><textarea id="nachricht" name="nachricht" rows="5" maxlength="2000" required><?= $safe($message) ?></textarea>
  <div class="no" aria-hidden="true"><label for="website">Bitte leer lassen</label><input id="website" name="website" tabindex="-1" autocomplete="off"></div>
  <button>Nachricht senden</button>
</form>
<?php endif ?>
</html>
