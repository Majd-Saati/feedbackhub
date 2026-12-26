import {
  Body,
  Controller,
  Delete,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Put,
} from '@nestjs/common';
import {
  ApiCreatedResponse,
  ApiNoContentResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { AdminOnly } from '../auth/auth.decorators';
import { ApiErrors } from '../common/errors/api-errors.decorator';
import { CategoriesService } from './categories.service';
import { CategoryDto } from './dto/category.dto';
import { CreateCategoryDto } from './dto/create-category.dto';
import { ReorderDto } from './dto/reorder.dto';
import { UpdateCategoryDto } from './dto/update-category.dto';

@AdminOnly()
@ApiTags('Admin: categories')
@Controller('admin/categories')
export class CategoriesController {
  constructor(private readonly categories: CategoriesService) {}

  @Post()
  @ApiOperation({ summary: 'Add a category at the end of the list' })
  @ApiCreatedResponse({ type: CategoryDto })
  @ApiErrors(HttpStatus.BAD_REQUEST, HttpStatus.CONFLICT)
  create(@Body() input: CreateCategoryDto): Promise<CategoryDto> {
    return this.categories.create(input);
  }

  @Put('order')
  @ApiOperation({ summary: 'Change the display order' })
  @ApiOkResponse({ type: [CategoryDto] })
  @ApiErrors(HttpStatus.BAD_REQUEST, HttpStatus.CONFLICT)
  reorder(@Body() { ids }: ReorderDto): Promise<CategoryDto[]> {
    return this.categories.reorder(ids);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Edit, retire or restore a category' })
  @ApiOkResponse({ type: CategoryDto })
  @ApiErrors(HttpStatus.BAD_REQUEST, HttpStatus.NOT_FOUND, HttpStatus.CONFLICT)
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() changes: UpdateCategoryDto,
  ): Promise<CategoryDto> {
    return this.categories.update(id, changes);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete a category that no request uses' })
  @ApiNoContentResponse()
  @ApiErrors(HttpStatus.BAD_REQUEST, HttpStatus.NOT_FOUND, HttpStatus.CONFLICT)
  remove(@Param('id', ParseUUIDPipe) id: string): Promise<void> {
    return this.categories.remove(id);
  }
}
