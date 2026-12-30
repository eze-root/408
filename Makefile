# Run targets through uv so Sphinx resolves from the project environment:
#   uv run make dirhtml
SPHINXOPTS    ?=
SPHINXBUILD   ?= python -m sphinx
SOURCEDIR     = source
BUILDDIR      = build

help:
	@$(SPHINXBUILD) -M help "$(SOURCEDIR)" "$(BUILDDIR)" $(SPHINXOPTS) $(O)

.PHONY: help Makefile html dirhtml papers slides

papers:
	@bash scripts/build-papers.sh

slides:
	@python scripts/build_slides.py --out "$(BUILDDIR)/dirhtml/slides"

html dirhtml: papers
	@bash scripts/build_css.sh
	@$(SPHINXBUILD) -M $@ "$(SOURCEDIR)" "$(BUILDDIR)" $(SPHINXOPTS) $(O)
	@python scripts/build_slides.py --out "$(BUILDDIR)/$@/slides"

%: Makefile
	@$(SPHINXBUILD) -M $@ "$(SOURCEDIR)" "$(BUILDDIR)" $(SPHINXOPTS) $(O)
