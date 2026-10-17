# Versões e validação

Estado atual: **0.5.0**. O número do manifesto não comprova publicação.
Fonte de versão: `api/pom.xml, tests/package.json e tests/package-lock.json`.

## Validar

```text
node scripts/check-version.mjs
docker compose up -d --build
npm --prefix tests ci
npm --prefix tests run tsc
npm --prefix tests run wait:api
npm --prefix tests test
```

A API e a suíte interna acompanham a versão do produto. CHANGELOG.md é o histórico da mesma versão. O CI verifica a igualdade antes dos testes. Dependabot major de Spring Boot e springdoc deve ser validado em conjunto. Habilite GitHub Pages com origem GitHub Actions: falhas de publicação são visíveis no pipeline.

## Preparar uma release

1. Revise o diff e confirme que o commit contém apenas as mudanças previstas.
2. Atualize a versão nos manifestos aplicáveis e as notas de mudanças. Remova
   `-SNAPSHOT` somente ao preparar uma versão publicável. Para versões de teste,
   use um identificador de pré-release e marque essa condição na release.
3. Execute os checks acima e os testes de integração necessários. Registre
   limitações e plataformas não verificadas; não anuncie cobertura não executada.
4. Crie a tag `vMAJOR.MINOR.PATCH` no commit validado e associe os artefatos a ele.
   Tags já publicadas são imutáveis. Não crie versões retroativas só para preencher histórico.
5. Nas notas, informe mudanças, compatibilidade, instalação, migração e limitações.
   Publique somente depois de revisar o pacote e a documentação da mesma versão.

Correções compatíveis incrementam patch; recursos compatíveis incrementam minor;
quebras de contrato exigem revisão de major. Durante 0.x, declare explicitamente
mudanças incompatíveis e a política de suporte. Nem toda alteração de documentação
exige uma nova release de produto.
