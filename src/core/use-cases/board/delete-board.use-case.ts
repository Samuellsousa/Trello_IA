import { IBoardRepository } from '../../domain/repositories/i-board-repository';

export class DeleteBoardUseCase {
  constructor(private readonly boardRepository: IBoardRepository) {}

  async execute(boardId: string): Promise<boolean> {
    if (!boardId) {
      throw new Error('Identificador do projeto é obrigatório.');
    }
    return this.boardRepository.deleteBoard(boardId);
  }
}
